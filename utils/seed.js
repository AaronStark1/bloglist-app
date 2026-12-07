// Idempotent seed for the BlogList index.
//
//   npm run seed                 inserts the seed catalog, but only into a database with no blogs
//   npm run seed -- --force      adds whichever seed entries are missing next to the existing ones
//   npm run seed -- --dry-run    prints what would be inserted and writes nothing
//
// Entries are matched on title (ignoring case and whitespace) and contributors on
// username, so a second run never duplicates anything. Existing records are never
// deleted or edited; the only update is adding a newly seeded entry to the `blogs`
// list of the seed contributor it is credited to. Contributors that have to be
// created get the password in SEED_PASSWORD, or a random one printed at the end.
const crypto = require('crypto')
const bcrypt = require('bcrypt')
const mongoose = require('mongoose')
const config = require('./config')
const Blog = require('../models/blog')
const User = require('../models/user')
const catalog = require('./seed-data.json')

const args = new Set(process.argv.slice(2))
const force = args.has('--force')
const dryRun = args.has('--dry-run')

const normalizeTitle = (title) => String(title).trim().replace(/\s+/g, ' ').toLowerCase()

const describe = (uri) => {
  try {
    const url = new URL(uri)
    return `${url.host}${url.pathname}`
  } catch {
    return '(unparseable URI)'
  }
}

const seed = async () => {
  if (!config.MONGODB_URI) {
    throw new Error('MONGODB_URI is not set (TEST_MONGODB_URI when NODE_ENV=test).')
  }

  mongoose.set('strictQuery', false)
  await mongoose.connect(config.MONGODB_URI)
  console.log(`seed: ${describe(config.MONGODB_URI)}${dryRun ? ' (dry run, nothing will be written)' : ''}`)

  const [blogCount, userCount] = await Promise.all([Blog.countDocuments(), User.countDocuments()])
  console.log(`seed: found ${blogCount} blogs and ${userCount} users`)

  if (blogCount > 0 && !force) {
    console.log('seed: the index already has entries, so nothing was inserted.')
    console.log('seed: run `npm run seed -- --force` to add the missing seed entries alongside them.')
    return
  }

  const existingTitles = new Set(
    (await Blog.find({}, { title: 1 }).lean()).map((blog) => normalizeTitle(blog.title))
  )
  const entries = catalog.entries.filter((entry) => !existingTitles.has(normalizeTitle(entry.title)))
  const usernames = [...new Set(entries.map((entry) => entry.loggedBy))]

  const contributors = new Map(
    (await User.find({ username: { $in: usernames } })).map((user) => [user.username, user])
  )
  const newContributors = catalog.contributors.filter(
    (person) => usernames.includes(person.username) && !contributors.has(person.username)
  )

  console.log(`seed: ${entries.length} of ${catalog.entries.length} catalog entries are missing`)
  entries.forEach((entry) => console.log(`  + ${entry.title} (${entry.author}) by @${entry.loggedBy}`))
  console.log(`seed: ${newContributors.length} contributor(s) to create`)
  newContributors.forEach((person) => console.log(`  + @${person.username} (${person.name})`))

  if (dryRun || entries.length === 0) {
    if (entries.length === 0) console.log('seed: nothing to insert.')
    return
  }

  let password = null
  if (newContributors.length > 0) {
    password = process.env.SEED_PASSWORD || crypto.randomBytes(9).toString('base64url')
    const passwordHash = await bcrypt.hash(password, 10)
    for (const person of newContributors) {
      const user = await new User({ username: person.username, name: person.name, passwordHash }).save()
      contributors.set(user.username, user)
    }
  }

  // insertMany keeps catalog order in the ObjectIds, which the landing curve uses as chronology.
  const inserted = await Blog.insertMany(
    entries.map(({ title, author, url, likes, comments, loggedBy }) => ({
      title,
      author,
      url,
      likes,
      comments,
      user: contributors.get(loggedBy)._id,
    }))
  )

  const idsByContributor = new Map()
  inserted.forEach((blog, index) => {
    const username = entries[index].loggedBy
    idsByContributor.set(username, [...(idsByContributor.get(username) || []), blog._id])
  })
  for (const [username, ids] of idsByContributor) {
    await User.updateOne({ _id: contributors.get(username)._id }, { $addToSet: { blogs: { $each: ids } } })
  }

  console.log(`seed: inserted ${inserted.length} entries and ${newContributors.length} contributor(s)`)
  if (newContributors.length > 0 && !process.env.SEED_PASSWORD) {
    console.log(`seed: new contributors sign in with the password "${password}" (set SEED_PASSWORD to choose one)`)
  }
}

seed()
  .catch((error) => {
    console.error(`seed: failed: ${error.message}`)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())

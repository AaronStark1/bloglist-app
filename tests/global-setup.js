// Runs once before the test files (node --test --test-global-setup).
//
// The API tests delete every blog and user in beforeEach, so they must never
// reach the development/production database. If TEST_MONGODB_URI is set it is
// used as-is; otherwise an in-memory MongoDB is started for the run. Either
// way, the run is refused if the test database is the one in MONGODB_URI.
require('dotenv').config()

let mongod = null

const databaseOf = (uri) => {
  try {
    const url = new URL(uri)
    return `${url.host.toLowerCase()}${url.pathname.replace(/\/+$/, '') || '/test'}`
  } catch {
    return uri
  }
}

async function globalSetup() {
  if (!process.env.TEST_MONGODB_URI) {
    const { MongoMemoryServer } = require('mongodb-memory-server')
    mongod = await MongoMemoryServer.create()
    process.env.TEST_MONGODB_URI = mongod.getUri('bloglist-test')
  }

  const { MONGODB_URI, TEST_MONGODB_URI } = process.env
  if (MONGODB_URI && databaseOf(MONGODB_URI) === databaseOf(TEST_MONGODB_URI)) {
    throw new Error(
      'TEST_MONGODB_URI points at the same database as MONGODB_URI. ' +
      'The API tests delete every blog and user, so they refuse to run there.'
    )
  }
}

async function globalTeardown() {
  if (mongod) await mongod.stop()
}

module.exports = { globalSetup, globalTeardown }

const path = require('path')
const config = require('./utils/config')
const express = require('express')
const app = express()
const cors = require('cors')
const blogsRouter = require('./controllers/blogs')
const usersRouter = require('./controllers/users')
const loginRouter = require('./controllers/login')
const middleware = require('./utils/middleware')
const logger = require('./utils/logger')
const mongoose = require('mongoose')

mongoose.set('strictQuery', false)

logger.info('connecting to', config.MONGODB_URI)

mongoose.connect(config.MONGODB_URI)
  .then(() => {
    logger.info('connected to MongoDB')
  })
  .catch((error) => {
    logger.error('error connecting to MongoDB:', error.message)
  })

const distPath = path.join(__dirname, 'dist')

app.use(cors())
// Vite fingerprints everything under /assets, so those files never change.
app.use('/assets', express.static(path.join(distPath, 'assets'), { immutable: true, maxAge: '1y' }))
app.use(express.static(distPath))
app.use(express.json())

app.use(middleware.requestLogger)
app.use(middleware.tokenExtractor)


app.use('/api/blogs', blogsRouter)
app.use('/api/users', usersRouter)
app.use('/api/login', loginRouter)

if (process.env.NODE_ENV === 'test') {
  const testingRouter = require('./controllers/testing')
  app.use('/api/testing', testingRouter)
}

// SPA fallback: client routes (/login, /blogs/:id, /users/:id, …) get the app
// shell on a hard refresh. /api/* and requests for missing files still 404.
app.get(/^(?!\/api(?:\/|$)).*/, (request, response, next) => {
  if (path.extname(request.path) || !request.accepts('html')) return next()
  response.sendFile(path.join(distPath, 'index.html'), (error) => {
    if (error && !response.headersSent) next()
  })
})

app.use(middleware.unknownEndpoint)
app.use(middleware.errorHandler)

module.exports = app
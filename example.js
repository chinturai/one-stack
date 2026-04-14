const {
  createApp,
  connectDB,
  createModel,
  setupAuth,
  createCRUDRoutes
} = require('./src');

const app = createApp();

connectDB('mongodb+srv://crai6115_db_user:qfgvSWnubXclQnAi@cluster0.m1ytpgz.mongodb.net/?appName=Cluster0');

const User = createModel(
  'User',
  { name: String, email: { type: String, required: true, unique: true }, password: { type: String, required: true } },
  { hashPassword: true }
);

setupAuth(app, {
  userModel: User,
  jwtSecret: 'test-secret',
  routes: ['register', 'login', 'me']
});

createCRUDRoutes(app, '/users', User);

app.listen(3000, () => console.log('Listening on http://localhost:3000'));
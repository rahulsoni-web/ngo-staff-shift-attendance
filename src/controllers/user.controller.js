const userService = require('../services/user.service');

async function listUsers(req, res) {
  const users = await userService.listUsers(req.query);
  res.json({ users });
}

async function getUser(req, res) {
  const user = await userService.getUserById(req.params.id);
  res.json({ user });
}

async function createUser(req, res) {
  const user = await userService.createUser(req.body);
  res.status(201).json({ user });
}

async function updateUser(req, res) {
  const user = await userService.updateUser(req.params.id, req.body);
  res.json({ user });
}

async function deleteUser(req, res) {
  await userService.deleteUser(req.params.id);
  res.status(204).send();
}

module.exports = {
  listUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
};

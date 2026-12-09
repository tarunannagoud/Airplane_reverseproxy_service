const Crud = require("./crud_repository");
const { User } = require("../models");
const { where } = require("sequelize");
class Users extends Crud {
  constructor() {
    super(User);
  }
  async getbyEmail(email) {
    try {
      const user = await User.findOne({
        where: {
          email: email.email,
        },
      });
      return user;
    } catch (error) {
      throw new Error(error);
    }
  }
}
module.exports = Users;

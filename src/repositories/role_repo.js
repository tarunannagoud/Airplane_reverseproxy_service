const { where } = require("sequelize");
const { Roles } = require("../models");
const Crud = require("./crud_repository");

class Role extends Crud {
  constructor() {
    super(Roles);
  }
  async getRole(role) {
    try {
      const res = await Roles.findOne({
        where: {
          name: role,
        },
      });
      return res;
    } catch (error) {
      throw new Error(error);
    }
  }
}
module.exports = Role;

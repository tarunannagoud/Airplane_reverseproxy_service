"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Roles extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      this.belongsToMany(models.User, {
        through: models.user_role,
        foreignKey: "roleId",
        otherKey: "userId",
      });
    }
  }
  Roles.init(
    {
      name: {
        type: DataTypes.ENUM,
        values: ["admin", "customer", "airplaneOwner"],
      },
    },
    {
      sequelize,
      modelName: "Roles",
    },
  );
  return Roles;
};

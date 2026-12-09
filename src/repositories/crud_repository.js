const { where } = require("sequelize");

class Crud {
  constructor(model) {
    this.model = model;
  }
  async create(data) {
    try {
      const response = await this.model.create(data);
      return response;
    } catch (error) {
      throw new Error(error);
    }
  }
  async get() {
    try {
      const response = await this.model.findAll();
      return response;
    } catch (error) {
      throw new Error(error);
    }
  }
  async findById(id) {
    try {
      const response = await this.model.findByPk(id);
      return response;
    } catch (error) {
      throw new Error(error);
    }
  }
  async update(data) {
    try {
      const response = await this.model.update(data, {
        where: {
          id: data.id,
        },
      });
      return response;
    } catch (error) {
      throw new Error(error);
    }
  }
  async delete(data) {
    try {
      const response = await this.model.update({
        where: {
          id: data.id,
        },
      });
      return response;
    } catch (error) {
      throw new Error(error);
    }
  }
}
module.exports = Crud;

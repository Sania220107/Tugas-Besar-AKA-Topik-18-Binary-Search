'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Product extends Model {}

  Product.init(
    {
      title: { type: DataTypes.TEXT, allowNull: false },
      // DECIMAL dikembalikan Sequelize sebagai string -> selalu Number() sebelum dibandingkan
      price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
      stars: { type: DataTypes.FLOAT, allowNull: false },
      reviews: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      category: { type: DataTypes.STRING(255), allowNull: true },
    },
    { sequelize, modelName: 'Product', tableName: 'Products' }
  );

  return Product;
};

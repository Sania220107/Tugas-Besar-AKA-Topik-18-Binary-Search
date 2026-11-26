'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Products', {
      id: { allowNull: false, autoIncrement: true, primaryKey: true, type: Sequelize.INTEGER },
      title: { type: Sequelize.TEXT, allowNull: false },
      price: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      stars: { type: Sequelize.FLOAT, allowNull: false },
      reviews: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      category: { type: Sequelize.STRING(255), allowNull: true },
      createdAt: { allowNull: false, type: Sequelize.DATE },
      updatedAt: { allowNull: false, type: Sequelize.DATE },
    });

    // Index dipakai untuk pembanding "query SQL (WHERE)" di halaman perbandingan
    await queryInterface.addIndex('Products', ['price'], { name: 'idx_products_price' });
    await queryInterface.addIndex('Products', ['stars'], { name: 'idx_products_stars' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('Products');
  },
};

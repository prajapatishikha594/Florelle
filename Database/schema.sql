
-- Florelle Database Schema
CREATE DATABASE IF NOT EXISTS florelle;
USE florelle;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  user_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(15),
  role VARCHAR(20) NOT NULL DEFAULT 'CUSTOMER',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Address table
CREATE TABLE IF NOT EXISTS address (
  address_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  phone VARCHAR(15) NOT NULL,
  address_line VARCHAR(255) NOT NULL,
  city VARCHAR(50) NOT NULL,
  pincode VARCHAR(10) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Bouquet design table
CREATE TABLE IF NOT EXISTS bouquet_design (
  design_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  description VARCHAR(255),
  base_price DECIMAL(8,2) NOT NULL,
  total_slots INT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- Design slots table
CREATE TABLE IF NOT EXISTS design_slot (
  slot_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  design_id BIGINT NOT NULL,
  slot_no INT NOT NULL,
  position_name VARCHAR(20) NOT NULL,
  FOREIGN KEY (design_id) REFERENCES bouquet_design(design_id) ON DELETE CASCADE
);

-- Flowers table
CREATE TABLE IF NOT EXISTS flower (
  flower_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  colour VARCHAR(30),
  description VARCHAR(255),
  price_per_stem DECIMAL(8,2) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
  order_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  address_id BIGINT NOT NULL,
  design_id BIGINT NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  gift_message VARCHAR(200),
  status VARCHAR(20) NOT NULL DEFAULT 'PLACED',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id),
  FOREIGN KEY (design_id) REFERENCES bouquet_design(design_id),
  FOREIGN KEY (address_id) REFERENCES address(address_id),
  INDEX idx_orders_user (user_id),
  INDEX idx_orders_status (status)
);

-- Order items table
CREATE TABLE IF NOT EXISTS order_item (
  item_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT NOT NULL,
  slot_no INT NOT NULL,
  flower_id BIGINT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
  FOREIGN KEY (flower_id) REFERENCES flower(flower_id),
  UNIQUE KEY unique_order_slot (order_id, slot_no)
);

-- Payment table
CREATE TABLE IF NOT EXISTS payment (
  payment_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT NOT NULL,
  payment_method VARCHAR(10) NOT NULL,
  payment_status VARCHAR(10) NOT NULL DEFAULT 'PENDING',
  amount DECIMAL(10,2) NOT NULL,
  paid_at TIMESTAMP NULL,
  FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE
);

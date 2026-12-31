CREATE DATABASE IF NOT EXISTS streaming;
USE streaming;
CREATE TABLE users (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255), google_id VARCHAR(100), role ENUM('user','admin') DEFAULT 'user', last_active DATETIME);
CREATE TABLE titles (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(150) NOT NULL, type ENUM('movie','series') NOT NULL,
  genre VARCHAR(50), description TEXT, poster_url VARCHAR(500));
CREATE TABLE videos (id INT AUTO_INCREMENT PRIMARY KEY, title_id INT NOT NULL, name VARCHAR(150), season INT, episode INT,
  duration_seconds INT, video_url VARCHAR(500), FOREIGN KEY (title_id) REFERENCES titles(id));
CREATE TABLE watch_history (user_id INT, video_id INT, stopped_at INT DEFAULT 0, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, video_id), FOREIGN KEY (user_id) REFERENCES users(id), FOREIGN KEY (video_id) REFERENCES videos(id));
CREATE TABLE plans (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50), type ENUM('prepaid','postpaid'), price DECIMAL(10,2));
CREATE TABLE subscriptions (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT, plan_id INT, balance DECIMAL(10,2) DEFAULT 0,
  status ENUM('active','cancelled') DEFAULT 'active', FOREIGN KEY (user_id) REFERENCES users(id), FOREIGN KEY (plan_id) REFERENCES plans(id));
CREATE TABLE invoices (id INT AUTO_INCREMENT PRIMARY KEY, subscription_id INT, amount DECIMAL(10,2), late_fee DECIMAL(10,2) DEFAULT 0,
  due_date DATE, status ENUM('pending','paid','overdue') DEFAULT 'pending', FOREIGN KEY (subscription_id) REFERENCES subscriptions(id));

INSERT INTO plans (name,type,price) VALUES ('Prepaid Monthly','prepaid',500),('Postpaid Monthly','postpaid',700);
INSERT INTO titles (name,type,genre,description) VALUES ('Big Buck Bunny','movie','Animation','Open movie by Blender');
INSERT INTO videos (title_id,name,duration_seconds,video_url) VALUES (1,'Big Buck Bunny',596,'/videos/bunny.mp4');

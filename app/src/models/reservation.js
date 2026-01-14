const mysql = require('mysql2/promise');

// Database connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  connectionLimit: 10,
  waitForConnections: true,
  queueLimit: 0
});

// Test database connection
pool.getConnection()
  .then(connection => {
    console.log('Database connected successfully');
    connection.release();
  })
  .catch(err => {
    console.error('Database connection failed:', err.message);
  });

class Reservation {
  // Get all reservations
  static async getAll() {
    const [rows] = await pool.query(
      'SELECT * FROM reservations ORDER BY created_at DESC'
    );
    return rows;
  }

  // Get reservation by ID
  static async getById(id) {
    const [rows] = await pool.query(
      'SELECT * FROM reservations WHERE id = ?',
      [id]
    );
    return rows[0];
  }

  // Create new reservation
  static async create(data) {
    const {
      user_name,
      user_email,
      reservation_date,
      reservation_time,
      number_of_people,
      special_requests
    } = data;

    const [result] = await pool.query(
      `INSERT INTO reservations
       (user_name, user_email, reservation_date, reservation_time, number_of_people, special_requests, status)
       VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
      [user_name, user_email, reservation_date, reservation_time, number_of_people, special_requests || null]
    );

    return this.getById(result.insertId);
  }

  // Update reservation
  static async update(id, data) {
    const updates = [];
    const values = [];

    // Build dynamic UPDATE query
    Object.keys(data).forEach(key => {
      if (data[key] !== undefined) {
        updates.push(`${key} = ?`);
        values.push(data[key]);
      }
    });

    if (updates.length === 0) {
      throw new Error('更新するフィールドがありません');
    }

    // Add updated_at
    updates.push('updated_at = NOW()');
    values.push(id);

    await pool.query(
      `UPDATE reservations SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    return this.getById(id);
  }

  // Delete reservation
  static async delete(id) {
    const [result] = await pool.query(
      'DELETE FROM reservations WHERE id = ?',
      [id]
    );
    return result.affectedRows > 0;
  }
}

module.exports = Reservation;

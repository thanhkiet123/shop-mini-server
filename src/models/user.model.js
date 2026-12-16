import pool from "../config/db.js";

const PUBLIC_FIELDS = "id, full_name AS fullName, email, role, created_at AS createdAt";

export async function findByEmail(email) {
  const [rows] = await pool.query(
    `SELECT ${PUBLIC_FIELDS}, password_hash AS passwordHash FROM users WHERE email = ?`,
    [email]
  );
  return rows[0];
}

export async function findById(id) {
  const [rows] = await pool.query(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`, [id]);
  return rows[0];
}

export async function create({ fullName, email, passwordHash, role = "customer" }) {
  const [result] = await pool.query(
    "INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)",
    [fullName, email, passwordHash, role]
  );
  return findById(result.insertId);
}
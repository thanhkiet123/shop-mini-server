import mysql from "mysql2/promise";

const useSsl =
  process.env.DB_SSL === "true" ||
  process.env.DATABASE_URL?.includes("ssl-mode=REQUIRED") ||
  process.env.DATABASE_URL?.includes("sslaccept=strict") ||
  process.env.DATABASE_URL?.includes("ssl=true");

const sslConfig = useSsl
  ? { rejectUnauthorized: process.env.DB_SSL_STRICT === "true" }
  : undefined;

const pool = process.env.DATABASE_URL
  ? mysql.createPool({
      uri: process.env.DATABASE_URL,
      waitForConnections: true,
      connectionLimit: 10,
      ...(sslConfig ? { ssl: sslConfig } : {}),
    })
  : mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      ...(sslConfig ? { ssl: sslConfig } : {}),
    });

export default pool;

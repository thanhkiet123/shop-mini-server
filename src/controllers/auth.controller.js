import bcrypt from "bcryptjs";
import * as User from "../models/user.model.js";
import { signToken } from "../utils/token.js";
import { HttpError } from "../utils/HttpError.js";

const SALT_ROUNDS = 10;

export async function register(req, res) {
  const { fullName, email, password } = req.valid.body;
  if (await User.findByEmail(email)) {
    throw new HttpError(409, "Email đã được đăng ký");
  }
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ fullName, email, passwordHash });
  res.status(201).json({ user, token: signToken(user) });
}

export async function login(req, res) {
  const { email, password } = req.valid.body;
  const found = await User.findByEmail(email);
  const ok = found && (await bcrypt.compare(password, found.passwordHash));
  if (!ok) throw new HttpError(401, "Email hoặc mật khẩu không đúng");
  const { passwordHash: _omit, ...user } = found;
  res.json({ user, token: signToken(user) });
}

export async function me(req, res) {
  res.json(req.user);
}

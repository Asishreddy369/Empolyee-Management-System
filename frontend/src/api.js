import { API_BASE } from "./api/base.js";

const API = API_BASE;

export async function getEmployees() {
  const res = await fetch(`${API}/api/employees`);
  return res.json();
}

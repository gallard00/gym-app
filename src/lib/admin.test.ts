import { describe, expect, it } from "vitest";
import { filterUsers, summarizeUsers, type AdminUser } from "./admin";

const user = (email: string, p: Partial<AdminUser> = {}): AdminUser => ({
  id: email,
  email,
  provider: "google",
  created_at: "2026-12-01T10:00:00Z",
  last_sign_in_at: "2026-12-18T10:00:00Z",
  banned: false,
  is_admin: false,
  sessions_done: 0,
  sessions_pending: 0,
  last_workout: null,
  ...p,
});

const users = [
  user("ana@mail.com", { is_admin: true, sessions_done: 4 }),
  user("beto@mail.com", { banned: true, sessions_done: 1 }),
  user("carla@mail.com", { last_sign_in_at: "2026-11-01T10:00:00Z" }),
];

describe("panel de administrador", () => {
  it("filtra por estado", () => {
    expect(filterUsers(users, "todos", "").length).toBe(3);
    expect(filterUsers(users, "activos", "").map((u) => u.email)).toEqual(["ana@mail.com", "carla@mail.com"]);
    expect(filterUsers(users, "bloqueados", "").map((u) => u.email)).toEqual(["beto@mail.com"]);
    expect(filterUsers(users, "admins", "").map((u) => u.email)).toEqual(["ana@mail.com"]);
  });

  it("busca por email sin importar mayúsculas", () => {
    expect(filterUsers(users, "todos", "  CARLA ").map((u) => u.email)).toEqual(["carla@mail.com"]);
    expect(filterUsers(users, "bloqueados", "ana")).toEqual([]);
  });

  it("resume totales", () => {
    expect(summarizeUsers(users, new Date("2026-12-19T12:00:00Z"))).toEqual({
      total: 3,
      activeWeek: 2,
      banned: 1,
      workoutsDone: 5,
    });
  });
});

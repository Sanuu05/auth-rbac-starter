import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireRole } from "../middleware/auth";
import { store } from "../store/store";
import { notFound } from "../utils/errors";

const router = Router();
router.use(requireAuth);

/** Admin + manager can list users. Regular users get 403. */
router.get("/", requireRole("admin", "manager"), async (_req, res, next) => {
  try {
    const users = await store.listUsers();
    res.json({ users: users.map(({ passwordHash: _o, ...u }) => u) });
  } catch (e) {
    next(e);
  }
});

const roleSchema = z.object({ role: z.enum(["admin", "manager", "user"]) });

/** Only admin can change roles. */
router.patch("/:id/role", requireRole("admin"), async (req, res, next) => {
  try {
    const { role } = roleSchema.parse(req.body);
    const updated = await store.updateUserRole(req.params.id, role);
    if (!updated) throw notFound("User not found");
    const { passwordHash: _o, ...user } = updated;
    res.json({ user });
  } catch (e) {
    next(e);
  }
});

export default router;

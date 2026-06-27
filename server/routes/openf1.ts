import { Router, Request, Response } from "express";
import { openf1Service } from "../services/openf1";

const router = Router();

type Handler = (req: Request, res: Response) => Promise<void>;

function wrap(handler: Handler) {
  return (req: Request, res: Response) => {
    handler(req, res).catch((err) => {
      console.error("[OpenF1 Route]", err);
      const message = err instanceof Error ? err.message : "Internal server error";
      const status = message.includes("OpenF1 returned 401") ? 502 : 500;
      res.status(status).json({
        success: false,
        message,
        data: [],
      });
    });
  };
}

function validateParams(req: Request, allowed: string[]): Record<string, string> {
  const params: Record<string, string> = {};
  for (const key of allowed) {
    const val = req.query[key];
    if (typeof val === "string" && val.length > 0) {
      params[key] = val;
    }
  }
  return params;
}

router.get(
  "/weather",
  wrap(async (req, res) => {
    const params = validateParams(req, ["meeting_key", "session_key"]);
    const { data, cached } = await openf1Service.getWeather(params);
    res.json({ success: true, message: cached ? "cached" : "ok", data });
  })
);

router.get(
  "/sessions",
  wrap(async (req, res) => {
    const params = validateParams(req, ["meeting_key", "session_key"]);
    const { data, cached } = await openf1Service.getSessions(params);
    res.json({ success: true, message: cached ? "cached" : "ok", data });
  })
);

router.get(
  "/laps",
  wrap(async (req, res) => {
    const params = validateParams(req, ["session_key", "driver_number"]);
    const { data, cached } = await openf1Service.getLaps(params);
    res.json({ success: true, message: cached ? "cached" : "ok", data });
  })
);

router.get(
  "/stints",
  wrap(async (req, res) => {
    const params = validateParams(req, ["session_key", "driver_number"]);
    const { data, cached } = await openf1Service.getStints(params);
    res.json({ success: true, message: cached ? "cached" : "ok", data });
  })
);

router.get(
  "/pit",
  wrap(async (req, res) => {
    const params = validateParams(req, ["session_key", "driver_number", "meeting_key"]);
    const { data, cached } = await openf1Service.getPitStops(params);
    res.json({ success: true, message: cached ? "cached" : "ok", data });
  })
);

router.get(
  "/drivers",
  wrap(async (req, res) => {
    const params = validateParams(req, ["session_key", "meeting_key", "driver_number"]);
    const { data, cached } = await openf1Service.getDrivers(params);
    res.json({ success: true, message: cached ? "cached" : "ok", data });
  })
);

router.get(
  "/team-radio",
  wrap(async (req, res) => {
    const params = validateParams(req, ["session_key", "meeting_key", "driver_number"]);
    const { data, cached } = await openf1Service.getTeamRadio(params);
    res.json({ success: true, message: cached ? "cached" : "ok", data });
  })
);

router.get(
  "/location",
  wrap(async (req, res) => {
    const params = validateParams(req, ["session_key", "meeting_key", "driver_number"]);
    const { data, cached } = await openf1Service.getLocation(params);
    res.json({ success: true, message: cached ? "cached" : "ok", data });
  })
);

router.get(
  "/intervals",
  wrap(async (req, res) => {
    const params = validateParams(req, ["session_key", "meeting_key", "driver_number"]);
    const { data, cached } = await openf1Service.getIntervals(params);
    res.json({ success: true, message: cached ? "cached" : "ok", data });
  })
);

router.get(
  "/car-data",
  wrap(async (req, res) => {
    const params = validateParams(req, ["session_key", "meeting_key", "driver_number"]);
    const { data, cached } = await openf1Service.getCarData(params);
    res.json({ success: true, message: cached ? "cached" : "ok", data });
  })
);

router.get(
  "/race-control",
  wrap(async (req, res) => {
    const params = validateParams(req, ["session_key", "meeting_key"]);
    const { data, cached } = await openf1Service.getRaceControl(params);
    res.json({ success: true, message: cached ? "cached" : "ok", data });
  })
);

router.get(
  "/meetings",
  wrap(async (req, res) => {
    const params = validateParams(req, ["meeting_key", "year"]);
    const { data, cached } = await openf1Service.getMeetings(params);
    res.json({ success: true, message: cached ? "cached" : "ok", data });
  })
);

export default router;

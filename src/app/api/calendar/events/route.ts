// app/api/calendar/events/route.ts
import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { DateTime } from "luxon";

import { listarItensPorIntervalo, aplicarBulkMove } from "../calendar.service";

export async function GET(req: NextRequest) {
  console.log("[api/calendar/events] GET start");
  try {
    const sessao = await auth.api.getSession({ headers: await headers() });
    if (!sessao) {
      console.log("[api/calendar/events] no session");
      return NextResponse.json({ error: "Usuário não autorizado" }, { status: 401 });
    }

    const url = new URL(req.url);
    const startParam = url.searchParams.get("start");
    const endParam = url.searchParams.get("end");
    const tz = url.searchParams.get("tz") ?? undefined;
    const q = url.searchParams.get("q") ?? undefined;
    const page = parseInt(url.searchParams.get("page") ?? "1", 10) || 1;
    const limit = parseInt(url.searchParams.get("limit") ?? "100", 10) || 100;

    if (!startParam || !endParam) {
      console.log("[api/calendar/events] missing params", { startParam, endParam });
      return NextResponse.json(
        { error: "Parâmetros 'start' e 'end' são obrigatórios (YYYY-MM-DD ou ISO)." },
        { status: 400 },
      );
    }

    const parseBoundary = (val: string, isEnd = false) => {
      const dateOnlyMatch = /^\d{4}-\d{2}-\d{2}$/.test(val);
      if (dateOnlyMatch) {
        if (tz) {
          const dt = DateTime.fromISO(val, { zone: tz });
          return (isEnd ? dt.endOf("day") : dt.startOf("day")).toUTC();
        } else {
          const dt = DateTime.fromISO(val, { zone: "UTC" });
          return (isEnd ? dt.endOf("day") : dt.startOf("day")).toUTC();
        }
      } else {
        const dt = tz ? DateTime.fromISO(val, { zone: tz }) : DateTime.fromISO(val);
        return dt.toUTC();
      }
    };

    const startUtc = parseBoundary(startParam, false);
    const endUtc = parseBoundary(endParam, true);

    if (!startUtc.isValid || !endUtc.isValid) {
      console.log("[api/calendar/events] invalid dates", { startUtc: startUtc.invalidReason, endUtc: endUtc.invalidReason });
      return NextResponse.json({ error: "Parâmetros 'start' ou 'end' inválidos." }, { status: 400 });
    }

    if (typeof listarItensPorIntervalo !== "function") {
      console.warn("[api/calendar/events] listarItensPorIntervalo not implemented");
      return NextResponse.json({
        data: [],
        meta: { start: startUtc.toISO(), end: endUtc.toISO(), total: 0, page, limit },
      });
    }

    // call service
    const result = await listarItensPorIntervalo(sessao.user.id, startUtc.toISO(), endUtc.toISO(), { q, page, limit });

    // Ensure result is defined and has items
    const items = result?.items ?? result?.data ?? [];
    const total = result?.total ?? 0;
    const outPage = result?.page ?? page;
    const outLimit = result?.limit ?? limit;

    console.log("[api/calendar/events] returning", { count: Array.isArray(items) ? items.length : 0 });

    return NextResponse.json({
      data: items,
      meta: { start: startUtc.toISO(), end: endUtc.toISO(), total, page: outPage, limit: outLimit },
    });
  } catch (err) {
    console.error("[api/calendar/events] error in GET", err);
    // Always return a Response in catch
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  console.log("[api/calendar/events] POST start");
  try {
    const sessao = await auth.api.getSession({ headers: await headers() });
    if (!sessao) {
      console.log("[api/calendar/events] no session (POST)");
      return NextResponse.json({ error: "Usuário não autorizado" }, { status: 401 });
    }

    const body = await req.json();

    if (!body || (!Array.isArray(body.moved) && !Array.isArray(body.newStarts))) {
      console.log("[api/calendar/events] invalid payload", body);
      return NextResponse.json({ error: "Payload inválido. Esperado 'moved' e/ou 'newStarts'." }, { status: 400 });
    }

    if (typeof aplicarBulkMove !== "function") {
      console.warn("[api/calendar/events] aplicarBulkMove not implemented");
      return NextResponse.json({ updated: [], failed: [] });
    }

    const result = await aplicarBulkMove(sessao.user.id, body);

    // Ensure we always return something
    return NextResponse.json({ updated: result?.updated ?? [], failed: result?.failed ?? [] });
  } catch (err) {
    console.error("[api/calendar/events] error in POST", err);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
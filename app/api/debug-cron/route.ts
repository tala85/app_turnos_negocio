import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  const esperado = process.env.CRON_SECRET;
  
  return NextResponse.json({
    recibido: auth,
    esperado: esperado ? `${esperado.slice(0, 8)}...` : "NO EXISTE",
    coinciden: auth === `Bearer ${esperado}`,
  });
}
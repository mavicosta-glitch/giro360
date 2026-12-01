import { NextResponse, type NextRequest } from "next/server";
import { revalidatePortalCache } from "@/application/actions/revalidate-portal";
import { createClassifiedBusinessSchema } from "@/domain/validation/schemas";
import { classifiedBusinessRepository } from "@/infrastructure/repositories/classified-business-repository";
import { getAdminSessionContext } from "@/infrastructure/supabase/auth-cookies";

export async function GET(request: NextRequest) {
  const activeOnly = request.nextUrl.searchParams.get("activeOnly") === "true";
  const segment = request.nextUrl.searchParams.get("segment") ?? undefined;
  const city = request.nextUrl.searchParams.get("city") ?? undefined;
  const search = request.nextUrl.searchParams.get("search") ?? undefined;

  const session = await getAdminSessionContext();

  if (!activeOnly && !session.isAdmin) {
    return NextResponse.json(
      { error: "Autenticação administrativa necessária." },
      { status: 401 }
    );
  }

  const [classifieds, tableReady] = await Promise.all([
    classifiedBusinessRepository.findAll(
      { activeOnly, segment, city, search },
      session.isAdmin ? session.accessToken : undefined
    ),
    classifiedBusinessRepository.isTableReady(
      session.isAdmin ? session.accessToken : undefined
    ),
  ]);

  return NextResponse.json({ classifieds, tableReady });
}

export async function POST(request: NextRequest) {
  const session = await getAdminSessionContext();
  if (!session.isAdmin) {
    return NextResponse.json(
      { error: "Autenticação administrativa necessária." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createClassifiedBusinessSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Dados da empresa inválidos. Verifique os campos obrigatórios.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const classified = await classifiedBusinessRepository.create(
      parsed.data,
      session.accessToken
    );
    revalidatePortalCache([`/classificados/${classified.slug}`]);
    return NextResponse.json({ classified }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erro ao cadastrar empresa nos classificados.",
      },
      { status: 400 }
    );
  }
}

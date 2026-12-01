import { NextResponse, type NextRequest } from "next/server";
import { revalidatePortalCache } from "@/application/actions/revalidate-portal";
import { updateClassifiedBusinessSchema } from "@/domain/validation/schemas";
import { classifiedBusinessRepository } from "@/infrastructure/repositories/classified-business-repository";
import { getAdminSessionContext } from "@/infrastructure/supabase/auth-cookies";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const session = await getAdminSessionContext();
  const { id } = await context.params;

  const classified = await classifiedBusinessRepository.findById(
    id,
    session.isAdmin ? session.accessToken : undefined
  );
  if (!classified || (!classified.isActive && !session.isAdmin)) {
    return NextResponse.json(
      { error: "Empresa não encontrada." },
      { status: 404 }
    );
  }

  return NextResponse.json({ classified });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const session = await getAdminSessionContext();
  if (!session.isAdmin) {
    return NextResponse.json(
      { error: "Autenticação administrativa necessária." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = updateClassifiedBusinessSchema.safeParse({ ...body, id });
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Dados para atualização inválidos.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const previous = await classifiedBusinessRepository.findById(
      id,
      session.accessToken
    );
    const classified = await classifiedBusinessRepository.update(
      parsed.data,
      session.accessToken
    );
    const paths = new Set([`/classificados/${classified.slug}`]);
    if (previous) {
      paths.add(`/classificados/${previous.slug}`);
    }
    revalidatePortalCache(Array.from(paths));
    return NextResponse.json({ classified });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erro ao atualizar empresa.",
      },
      { status: 400 }
    );
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const session = await getAdminSessionContext();
  if (!session.isAdmin) {
    return NextResponse.json(
      { error: "Autenticação administrativa necessária." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  try {
    const existing = await classifiedBusinessRepository.findById(
      id,
      session.accessToken
    );
    await classifiedBusinessRepository.delete(id, session.accessToken);
    revalidatePortalCache(
      existing ? [`/classificados/${existing.slug}`] : []
    );
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Erro ao excluir empresa.",
      },
      { status: 400 }
    );
  }
}

-- ============================================================================
-- CLASSIFICADOS & GUIA COMERCIAL FOCO BAHIA — TABELA, RLS, RPC E SEED INICIAL
-- Execute este script no Supabase SQL Editor (pode ser reexecutado com segurança).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.classified_businesses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  segment text NOT NULL,
  tagline text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  banner_image text NOT NULL,
  logo_image text NOT NULL DEFAULT '',
  gallery_images text[] NOT NULL DEFAULT '{}',
  products jsonb NOT NULL DEFAULT '[]'::jsonb,
  address text NOT NULL DEFAULT '',
  neighborhood text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT 'Salvador',
  state text NOT NULL DEFAULT 'BA',
  zip_code text NOT NULL DEFAULT '',
  maps_url text NOT NULL DEFAULT '',
  latitude double precision,
  longitude double precision,
  phone text NOT NULL DEFAULT '',
  whatsapp text NOT NULL DEFAULT '',
  website text NOT NULL DEFAULT '',
  instagram text NOT NULL DEFAULT '',
  opening_hours text NOT NULL DEFAULT '',
  is_featured boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  views bigint NOT NULL DEFAULT 0 CHECK (views >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_classified_active_order
  ON public.classified_businesses (is_active, is_featured DESC, display_order ASC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_classified_segment_city
  ON public.classified_businesses (segment, city);

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_classified_businesses_updated_at ON public.classified_businesses;
CREATE TRIGGER trg_classified_businesses_updated_at
  BEFORE UPDATE ON public.classified_businesses
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE FUNCTION public.increment_classified_views(target_slug text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.classified_businesses
  SET views = views + 1
  WHERE slug = target_slug AND is_active = true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_classified_views(text) TO anon, authenticated;

ALTER TABLE public.classified_businesses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "classifieds_public_read_active" ON public.classified_businesses;
CREATE POLICY "classifieds_public_read_active"
  ON public.classified_businesses FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "classifieds_admin_insert" ON public.classified_businesses;
CREATE POLICY "classifieds_admin_insert"
  ON public.classified_businesses FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "classifieds_admin_update" ON public.classified_businesses;
CREATE POLICY "classifieds_admin_update"
  ON public.classified_businesses FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "classifieds_admin_delete" ON public.classified_businesses;
CREATE POLICY "classifieds_admin_delete"
  ON public.classified_businesses FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Seed inicial demonstrativo (pode ser editado ou removido pelo Painel Admin)
INSERT INTO public.classified_businesses (
  name, slug, segment, tagline, description, banner_image, logo_image,
  gallery_images, products, address, neighborhood, city, state, zip_code,
  maps_url, phone, whatsapp, website, instagram, opening_hours,
  is_featured, is_active, display_order
)
VALUES
  (
    'Empório Dendê & Sabores da Bahia',
    'emporio-dende-sabores-da-bahia',
    'Gastronomia',
    'Culinária baiana autoral, cestas regionais e produtos artesanais direto de Salvador.',
    'Restaurante e empório especializado em ingredientes selecionados da Bahia, com pratos executivos, moquecas artesanais e entrega expressa em toda a Região Metropolitana de Salvador.',
    '/images/news/cultura-salvador.jpg',
    '/images/news/cultura-salvador.jpg',
    ARRAY['/images/news/cultura-salvador.jpg', '/images/news/bahia-ferry.jpg'],
    '[
      {"id":"prod-1","name":"Moqueca Baiana de Camarão (2 pessoas)","price":"R$ 138,00","description":"Acompanha arroz branco, pirão artesanal e farofa de dendê.","imageUrl":"/images/news/cultura-salvador.jpg"},
      {"id":"prod-2","name":"Kit Sabores da Bahia Premium","price":"R$ 89,90","description":"Azeite de dendê puro, pimenta artesanal, cocada e farinha de copioba.","imageUrl":"/images/news/bahia-ferry.jpg"}
    ]'::jsonb,
    'Rua das Laranjeiras, 145',
    'Pelourinho',
    'Salvador',
    'BA',
    '40026-230',
    '',
    '(71) 3321-4500',
    '71999990001',
    'https://www.focobahia.com.br',
    '@emporiodendeba',
    'Ter a Dom • 11h às 22h',
    true,
    true,
    1
  ),
  (
    'AgroOeste Soluções & Máquinas',
    'agrooeste-solucoes-e-maquinas',
    'Agronegócio',
    'Peças agrícolas, telemetria de precisão e assistência técnica para o produtor baiano.',
    'Atendimento completo para propriedades rurais do Oeste da Bahia e interior do estado, com estoque a pronta entrega de peças, sensores de colheita e manutenção preventiva em campo.',
    '/images/news/agro-bahia.jpg',
    '/images/news/agro-bahia.jpg',
    ARRAY['/images/news/agro-bahia.jpg', '/images/news/economia-porto.jpg'],
    '[
      {"id":"prod-3","name":"Kit Telemetria GPS para Colheitadeiras","price":"Sob consulta","description":"Monitoramento em tempo real de produtividade por hectare com instalação inclusa.","imageUrl":"/images/news/agro-bahia.jpg"},
      {"id":"prod-4","name":"Revisão Preventiva de Frota Agrícola","price":"A partir de R$ 950,00","description":"Diagnóstico eletrônico completo com equipe técnica móvel na fazenda.","imageUrl":"/images/news/economia-porto.jpg"}
    ]'::jsonb,
    'Av. Brasília, 2400',
    'Centro',
    'Luís Eduardo Magalhães',
    'BA',
    '47850-000',
    '',
    '(77) 3628-2100',
    '77999990002',
    '',
    '@agrooestebahia',
    'Seg a Sex • 07h30 às 18h | Sáb • 08h às 12h',
    true,
    true,
    2
  )
ON CONFLICT (slug) DO NOTHING;

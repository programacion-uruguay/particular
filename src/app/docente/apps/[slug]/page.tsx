import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth/guards";
import {
  buscarMiniAppPorSlug,
  construirUrlIframeMiniApp,
} from "@/lib/mini-apps";
import { MiniAppViewer } from "@/components/apps/MiniAppViewer";

export default async function DocenteAppViewerPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  await requireStaff();

  const { slug } = await params;
  const { tab } = await searchParams;
  const app = buscarMiniAppPorSlug(slug);
  if (!app) {
    notFound();
  }

  return (
    <MiniAppViewer
      app={app}
      iframeSrc={construirUrlIframeMiniApp(app, tab)}
      basePath="/docente/apps"
    />
  );
}

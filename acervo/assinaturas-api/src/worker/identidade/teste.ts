/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 / FT-008 · licença pendente */
import {
  exige,
  Falha,
  politica,
  digest,
  type Ambiente,
  type Servico,
} from "../ambiente";
import { reservarDocumento } from "./documento";
import { autenticar, verificarToken, type Perfil } from "./sessao";
import { identificador, lerCorpo, uuid } from "../../sdk/validacao";

/** Fontes privadas do ensaio. A resposta de revogação é vinculada ao sujeito e ao projeto consultados. */
export interface AutoridadeTeste {
  projetos: Record<string, Record<Perfil, string>>;
  consultar: (
    projeto: string,
    sub: string,
    sinal: AbortSignal,
  ) => Promise<{
    projeto: string;
    sub: string;
    ativo: boolean;
    verificado: number;
    validoDesde: number;
    forte: boolean;
  }>;
  consumir: (
    produto: string,
    projeto: string,
    desafio: string,
    prova: string,
    sinal: AbortSignal,
  ) => Promise<{ token: string; desafio: string; produto: string }>;
}

/** Binding IDENTIDADE. A comprovação de posse troca uma prova de uso único por token do aplicativo. */
export function identidadeTeste(fonte: AutoridadeTeste): Servico {
  return {
    async fetch(req) {
      try {
        const posse = req.url === "https://interno/posse";
        exige(
          req.method === "POST" &&
            (posse || req.url === "https://interno/validar"),
          403,
        );
        const d = (await lerCorpo(req, 16384)) as {
          ambiente: string;
          produto: string;
          projeto: string;
          perfil: Perfil;
          token: string;
          desafio: string;
          prova: string;
          emissor: string;
        };
        const perfil = posse ? "aplicativo" : d.perfil;
        const projetos = fonte.projetos[d.produto];
        exige(
          d.ambiente === "teste" &&
            identificador.test(d.produto) &&
            Object.hasOwn(fonte.projetos, d.produto) &&
            ["admin", "portal", "aplicativo"].includes(perfil) &&
            new Set([projetos.portal, projetos.admin, projetos.aplicativo])
              .size === 3 &&
            typeof d.projeto === "string" &&
            d.projeto &&
            projetos[perfil] === d.projeto,
          403,
        );
        const emissor = "https://securetoken.google.com/" + d.projeto;
        let token = d.token;
        if (posse) {
          exige(
            uuid.test(d.desafio) &&
              typeof d.prova === "string" &&
              d.prova.length > 0 &&
              d.prova.length <= 4096,
            403,
          );
          const prova = await fonte.consumir(
            d.produto,
            d.projeto,
            d.desafio,
            d.prova,
            req.signal,
          );
          exige(
            prova.produto === d.produto && prova.desafio === d.desafio,
            403,
          );
          token = prova.token;
        } else exige(d.emissor === emissor, 403);
        const { sujeito, limiteToken, autenticado } = await verificarToken(
          token,
          d.projeto,
        );
        const r = await fonte.consultar(d.projeto, sujeito, req.signal);
        const agora = Date.now();
        exige(
          !req.signal.aborted &&
            r.projeto === d.projeto &&
            r.sub === sujeito &&
            Number.isSafeInteger(r.verificado) &&
            r.verificado <= agora &&
            r.verificado + 300000 > agora &&
            Number.isSafeInteger(r.validoDesde) &&
            r.validoDesde >= 0 &&
            r.validoDesde <= r.verificado,
          503,
        );
        const valido =
          r.ativo === true &&
          autenticado >= r.validoDesde &&
          limiteToken > agora;
        const forte =
          valido && r.forte === true && agora - autenticado < 300000;
        return Response.json(
          {
            valido,
            forte,
            sub: sujeito,
            ambiente: "teste",
            emissor,
            projeto: d.projeto,
            verificado: r.verificado,
            expira: Math.min(limiteToken, r.verificado + 300000),
            ...(posse ? { desafio: d.desafio } : {}),
          },
          { headers: { "Cache-Control": "no-store" } },
        );
      } catch (err) {
        return new Response(null, {
          status: err instanceof Falha ? err.status : 503,
        });
      }
    },
  };
}

/** O cofre resolve somente a sessão da área pedida. O navegador não escolhe origens nem produtos. */
export interface CofreSessao {
  origem: string;
  area: "portal" | "admin";
  resolver: (
    id: string,
    sinal: AbortSignal,
  ) => Promise<{
    area: string;
    token: string;
    expira: number;
    produtos: { id: string; nome: string }[];
  }>;
  encerrar: (id: string, sinal: AbortSignal) => Promise<void>;
}

/** GET /sessao/{area} e POST /sair/{area} na mesma origem HTTPS, exclusivamente no ensaio. */
export async function sessaoTeste(
  req: Request,
  e: Ambiente,
  cofre: CofreSessao,
) {
  const headers = new Headers({
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  try {
    const u = new URL(req.url),
      area = cofre.area,
      sair = u.pathname === "/sair/" + area;
    exige(
      e.AMBIENTE === "teste" &&
        ["portal", "admin"].includes(area) &&
        u.protocol === "https:" &&
        u.origin === cofre.origem &&
        e.ORIGENS.split(",").includes(u.origin) &&
        !u.search &&
        req.headers.get("Sec-Fetch-Site") === "same-origin" &&
        (sair
          ? req.method === "POST" && req.headers.get("Origin") === u.origin
          : req.method === "GET" && u.pathname === "/sessao/" + area),
      403,
    );
    const nome = "__Host-" + area + "=",
      cookies =
        req.headers
          .get("Cookie")
          ?.split(/;\s*/)
          .filter((x) => x.startsWith(nome)) ?? [];
    const id = cookies[0]?.slice(nome.length);
    exige(cookies.length === 1 && /^[a-zA-Z0-9_-]{32,128}$/.test(id), 401);
    exige(
      e.LIMITE &&
        (await e.LIMITE.limit({ key: await digest(area + ":" + id) })).success,
      429,
    );
    const sinal = AbortSignal.any([req.signal, AbortSignal.timeout(4500)]);
    if (sair) {
      await cofre.encerrar(id, sinal);
      headers.set(
        "Set-Cookie",
        nome + "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0",
      );
      headers.set("Location", "/" + area + "/");
      return new Response(null, { status: 303, headers });
    }
    const dados = await cofre.resolver(id, sinal);
    exige(
      dados.area === area &&
        Number.isSafeInteger(dados.expira) &&
        dados.expira > Date.now() &&
        dados.produtos.length > 0 &&
        dados.produtos.length <= 20 &&
        new Set(dados.produtos.map((p) => p.id)).size === dados.produtos.length,
      401,
    );
    // Conferir cada vínculo no servidor. A validade comum termina na primeira expiração.
    let expira = dados.expira;
    const produtos = [];
    for (const { id, nome } of dados.produtos) {
      exige(
        !sinal.aborted &&
          identificador.test(id) &&
          typeof nome === "string" &&
          nome.trim() &&
          nome.length <= 128,
        403,
      );
      const json = await e.DB.prepare(
        "SELECT configuracao FROM produtos WHERE produto=? AND ativo=1",
      )
        .bind(id)
        .first<string>("configuracao");
      exige(json, 403);
      const p = politica(JSON.parse(json), "teste");
      exige(p.origens.includes(u.origin), 403);
      const sessao = await autenticar(e, p, id, "Bearer " + dados.token, area);
      if (area === "portal") await reservarDocumento(e, p, id, sessao);
      expira = Math.min(expira, sessao.expira);
      produtos.push({
        id,
        nome,
        ...(p.consultaHibrida && area === "portal"
          ? { hibrida: true, publicacao: e.HIBRIDA?.[id]?.publicacao }
          : {}),
        origensCheckout: area === "portal" ? [p.checkout] : [],
      });
    }
    exige(!sinal.aborted && expira > Date.now(), 503);
    return Response.json(
      { ambiente: "teste", token: dados.token, produtos, expira },
      { headers },
    );
  } catch (err) {
    return new Response(null, {
      status: err instanceof Falha ? err.status : 503,
      headers,
    });
  }
}

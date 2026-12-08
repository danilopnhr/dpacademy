// Cena 3D da maquete (feature 008, T012 e T018; research R4, R6 e R8).
//
// Componente React que cria a cena three.js uma vez, em `useEffect`, e só atualiza alvos (altura,
// cor, rótulos, opacidade) quando muda o mês, a métrica, a região ou a UF. A cena não calcula
// número: altura e cor vêm de `escala.ts`, a partir dos valores das medidas.

import { useEffect, useRef, useState, type ReactElement } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

import { maximoDaMetrica, ufsOrdenadas, valorDaMetrica, type DadosDaMaquete, type Metrica } from "./dados";
import { afastarRotulos } from "./rotulos";
import { alturaDoBloco, classeDaVariacao, COR_SEM_COMPARACAO, corDaVariacao, moeda, percentual } from "./escala";
import malha from "./malha-uf.json";

type Anel = readonly (readonly [number, number])[];
type Poligono = readonly Anel[];
const POLIGONOS = (malha as unknown as { ufs: Record<string, readonly Poligono[]> }).ufs;

export interface MaqueteCenaProps {
    dados: DadosDaMaquete;
    /** Índice do mês em `dados.meses`. */
    mes: number;
    metrica: Metrica;
    regiao: string | null;
    uf: string | null;
    /** `prefers-reduced-motion`: sem rotação, sem partículas, troca de mês sem animação. */
    movimentoReduzido: boolean;
    /** Ponteiro sobre uma UF (ou fora de todas), com a posição na tela. */
    aoPassar: (sigla: string | null, x: number, y: number) => void;
    /** Clique numa UF (ou fora de todas). */
    aoClicar: (sigla: string | null) => void;
}

/** Projeção equiretangular centrada no Brasil. */
const LON0 = -53;
const LAT0 = -15;
const ESCALA = 1.3;
const COS_LAT0 = Math.cos((LAT0 * Math.PI) / 180);
const projetar = ([lon, lat]: readonly [number, number]) =>
    new THREE.Vector2((lon - LON0) * COS_LAT0 * ESCALA, (lat - LAT0) * ESCALA);

const ROTULOS = 4;
const PARTICULAS = 700;

interface Bloco {
    sigla: string;
    malha: THREE.Mesh<THREE.ExtrudeGeometry, THREE.MeshStandardMaterial>;
    arestas: THREE.LineSegments<THREE.EdgesGeometry, THREE.LineBasicMaterial>;
    rotulo: CSS2DObject;
    elemento: HTMLDivElement;
    centro: THREE.Vector3;
    caixa: THREE.Box3;
    altura: number;
    alturaAlvo: number;
    cor: THREE.Color;
    corAlvo: THREE.Color;
    peso: number;
    ativo: boolean;
}

interface Cena {
    blocos: Map<string, Bloco>;
    controles: OrbitControls;
    /** Aplica os alvos sem animação (movimento reduzido e primeira pintura). */
    fixar: () => void;
    reduzido: { valor: boolean };
    ufSelecionada: { valor: string | null };
    /** Siglas com rótulo, da mais à menos importante: a UF selecionada e depois o ranking. */
    ordemDosRotulos: { valor: string[] };
    /** Já recebeu os primeiros alvos? Na primeira pintura os blocos não crescem do chão. */
    pintada: { valor: boolean };
}

/** WebGL disponível? Testado antes de criar o renderer, para mostrar o aviso sem exceção. */
function temWebGL(): boolean {
    try {
        const canvas = document.createElement("canvas");
        return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
    } catch {
        return false;
    }
}

function escreverRotulo(el: HTMLDivElement, sigla: string, valor: string, variacao: number | null): void {
    el.replaceChildren();
    const b = document.createElement("b");
    b.textContent = sigla;
    const v = document.createElement("span");
    v.textContent = ` ${valor} `;
    v.className = "text-muted-foreground";
    const p = document.createElement("span");
    p.textContent = percentual(variacao);
    p.className = classeDaVariacao(variacao); // rótulo no grafite: Ember não serve a texto pequeno (T026)
    el.append(b, v, p);
}

export function MaqueteCena(props: MaqueteCenaProps): ReactElement {
    const { dados, mes, metrica, regiao, uf, movimentoReduzido } = props;
    const palco = useRef<HTMLDivElement>(null);
    const cena = useRef<Cena | null>(null);
    const [semWebGL] = useState(() => !temWebGL());
    // callbacks sempre atuais, sem recriar a cena
    const eventos = useRef({ aoPassar: props.aoPassar, aoClicar: props.aoClicar });
    useEffect(() => {
        eventos.current = { aoPassar: props.aoPassar, aoClicar: props.aoClicar };
    }, [props.aoPassar, props.aoClicar]);

    // --- criação da cena (uma vez por conjunto de dados) ---
    useEffect(() => {
        const host = palco.current;
        if (!host || semWebGL) return;

        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.domElement.setAttribute("aria-hidden", "true");
        host.prepend(renderer.domElement);

        const rotulos = new CSS2DRenderer();
        rotulos.domElement.style.position = "absolute";
        rotulos.domElement.style.inset = "0";
        rotulos.domElement.style.pointerEvents = "none";
        host.appendChild(rotulos.domElement);

        const scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x08090b, 0.012);
        const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 500);
        camera.position.set(0, 44, 50);

        const controles = new OrbitControls(camera, renderer.domElement);
        controles.enableDamping = true;
        controles.maxPolarAngle = Math.PI * 0.46;
        controles.minDistance = 20;
        controles.maxDistance = 120;
        controles.target.set(0, 0, 2);
        controles.autoRotateSpeed = 0.35;

        scene.add(new THREE.AmbientLight(0xc5c9ce, 0.9));
        const sol = new THREE.DirectionalLight(0xffffff, 1.6);
        sol.position.set(-20, 40, 25);
        scene.add(sol);
        const contraluz = new THREE.DirectionalLight(0xf02a32, 0.5);
        contraluz.position.set(30, 10, -30);
        scene.add(contraluz);

        // chão de maquete com anéis vermelhos
        const descartaveis: { dispose: () => void }[] = [];
        const chao = new THREE.Mesh(
            new THREE.CircleGeometry(60, 96),
            new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 1 }),
        );
        chao.rotation.x = -Math.PI / 2;
        chao.position.y = -0.05;
        scene.add(chao);
        descartaveis.push(chao.geometry, chao.material);
        for (const [raio, opacidade] of [[34, 0.35], [44, 0.18], [54, 0.1]] as const) {
            const anel = new THREE.Mesh(
                new THREE.RingGeometry(raio, raio + 0.12, 128),
                new THREE.MeshBasicMaterial({ color: 0xb5121b, transparent: true, opacity: opacidade }),
            );
            anel.rotation.x = -Math.PI / 2;
            scene.add(anel);
            descartaveis.push(anel.geometry, anel.material);
        }

        // blocos das UFs
        const blocos = new Map<string, Bloco>();
        const grupo = new THREE.Group();
        scene.add(grupo);
        for (const [sigla, poligonos] of Object.entries(POLIGONOS)) {
            const formas = poligonos.map((poligono) => {
                const forma = new THREE.Shape(poligono[0].map(projetar));
                for (const furo of poligono.slice(1)) forma.holes.push(new THREE.Path(furo.map(projetar)));
                return forma;
            });
            const geometria = new THREE.ExtrudeGeometry(formas, { depth: 1, bevelEnabled: false });
            geometria.rotateX(-Math.PI / 2);
            geometria.computeBoundingBox();
            const material = new THREE.MeshStandardMaterial({
                color: COR_SEM_COMPARACAO, roughness: 0.45, metalness: 0.35, transparent: true,
            });
            const bloco = new THREE.Mesh(geometria, material);
            bloco.userData.sigla = sigla;
            bloco.scale.y = 0.35;
            const arestas = new THREE.LineSegments(
                new THREE.EdgesGeometry(geometria, 30),
                new THREE.LineBasicMaterial({ color: 0x62676e, transparent: true, opacity: 0.6 }),
            );
            bloco.add(arestas);
            grupo.add(bloco);

            const caixa = geometria.boundingBox!.clone();
            const centro = caixa.getCenter(new THREE.Vector3());
            const elemento = document.createElement("div");
            elemento.className = "maquete-rotulo";
            const rotulo = new CSS2DObject(elemento);
            rotulo.position.set(centro.x, 1, centro.z);
            rotulo.visible = false;
            scene.add(rotulo);
            blocos.set(sigla, {
                sigla, malha: bloco, arestas, rotulo, elemento, centro, caixa,
                altura: 0.35, alturaAlvo: 0.35,
                cor: new THREE.Color(COR_SEM_COMPARACAO), corAlvo: new THREE.Color(COR_SEM_COMPARACAO),
                peso: 0, ativo: true,
            });
        }

        // partículas: o dinheiro saindo da cota, na proporção do gasto do mês (decorativo, FR-007)
        const posicoes = new Float32Array(PARTICULAS * 3).fill(-99);
        const velocidades = new Float32Array(PARTICULAS);
        const vidas = new Float32Array(PARTICULAS);
        const origem: (string | null)[] = new Array(PARTICULAS).fill(null);
        const geometriaParticulas = new THREE.BufferGeometry();
        geometriaParticulas.setAttribute("position", new THREE.BufferAttribute(posicoes, 3));
        const materialParticulas = new THREE.PointsMaterial({
            color: 0xf02a32, size: 0.32, transparent: true, opacity: 0.85, depthWrite: false,
            blending: THREE.AdditiveBlending,
        });
        const particulas = new THREE.Points(geometriaParticulas, materialParticulas);
        scene.add(particulas);

        function sortearUf(): Bloco | null {
            let total = 0;
            for (const b of blocos.values()) if (b.ativo) total += b.peso;
            if (total <= 0) return null;
            let r = Math.random() * total;
            for (const b of blocos.values()) {
                if (!b.ativo) continue;
                r -= b.peso;
                if (r <= 0) return b;
            }
            return null;
        }
        function nascer(k: number): void {
            const b = sortearUf();
            if (!b) return;
            origem[k] = b.sigla;
            const { min, max } = b.caixa;
            const raio = Math.min(max.x - min.x, max.z - min.z) / 2.4;
            let x = b.centro.x;
            let z = b.centro.z;
            for (let t = 0; t < 6; t++) {
                const cx = THREE.MathUtils.lerp(min.x, max.x, Math.random());
                const cz = THREE.MathUtils.lerp(min.z, max.z, Math.random());
                if (Math.hypot(cx - b.centro.x, cz - b.centro.z) <= raio) { x = cx; z = cz; break; }
            }
            posicoes[k * 3] = x;
            posicoes[k * 3 + 1] = b.altura;
            posicoes[k * 3 + 2] = z;
            velocidades[k] = 0.04 + Math.random() * 0.05;
            vidas[k] = 1;
        }

        // brilho leve nos vermelhos
        const compositor = new EffectComposer(renderer);
        compositor.addPass(new RenderPass(scene, camera));
        const brilho = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.6, 0.55);
        compositor.addPass(brilho);
        compositor.addPass(new OutputPass());

        function redimensionar(): void {
            const w = host!.clientWidth;
            const h = host!.clientHeight;
            if (!w || !h) return;
            renderer.setSize(w, h);
            compositor.setSize(w, h);
            brilho.setSize(w, h);
            rotulos.setSize(w, h);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        }
        const observador = new ResizeObserver(redimensionar);
        observador.observe(host);
        redimensionar();

        // ponteiro: dica e clique (clique depois de arrastar não conta)
        const raio = new THREE.Raycaster();
        const ponteiro = new THREE.Vector2();
        let sobre: string | null = null;
        let inicio = { x: 0, y: 0 };
        let arrastou = false;
        const reduzido = { valor: false };
        const ufSelecionada = { valor: null as string | null };
        const ordemDosRotulos = { valor: [] as string[] };
        const aoBaixar = (e: PointerEvent): void => {
            inicio = { x: e.clientX, y: e.clientY };
            arrastou = false;
            controles.autoRotate = false;
        };
        const aoMover = (e: PointerEvent): void => {
            if (Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > 4) arrastou = true;
            const r = renderer.domElement.getBoundingClientRect();
            ponteiro.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
            raio.setFromCamera(ponteiro, camera);
            const acerto = raio.intersectObjects(grupo.children, false)[0];
            sobre = acerto ? (acerto.object.userData.sigla as string) : null;
            renderer.domElement.style.cursor = sobre ? "pointer" : "grab";
            eventos.current.aoPassar(sobre, e.clientX, e.clientY);
        };
        const aoSair = (): void => {
            sobre = null;
            eventos.current.aoPassar(null, 0, 0);
        };
        const aoClicar = (): void => {
            if (!arrastou) eventos.current.aoClicar(sobre);
        };
        renderer.domElement.addEventListener("pointerdown", aoBaixar);
        renderer.domElement.addEventListener("pointermove", aoMover);
        renderer.domElement.addEventListener("pointerleave", aoSair);
        renderer.domElement.addEventListener("click", aoClicar);

        function fixar(): void {
            for (const b of blocos.values()) {
                b.altura = b.alturaAlvo;
                b.cor.copy(b.corAlvo);
                aplicar(b);
            }
        }
        function aplicar(b: Bloco): void {
            b.malha.scale.y = b.altura;
            b.malha.material.color.copy(b.cor);
            const quente = Math.max(0, b.cor.r - b.cor.g) * 0.55;
            if (ufSelecionada.valor === b.sigla) b.malha.material.emissive.setRGB(0.12, 0.12, 0.14);
            else b.malha.material.emissive.setRGB(quente, 0, 0);
            b.rotulo.position.y = b.altura + 0.2;
        }

        const relogio = new THREE.Clock();
        renderer.setAnimationLoop(() => {
            const dt = Math.min(relogio.getDelta(), 0.05);
            const f = reduzido.valor ? 1 : 1 - Math.pow(0.002, dt);
            for (const b of blocos.values()) {
                b.altura += (b.alturaAlvo - b.altura) * f;
                b.cor.lerp(b.corAlvo, f);
                aplicar(b);
            }
            if (reduzido.valor) {
                particulas.visible = false;
            } else {
                particulas.visible = true;
                for (let k = 0; k < PARTICULAS; k++) {
                    vidas[k] -= dt * 0.45;
                    if (vidas[k] <= 0) {
                        posicoes[k * 3 + 1] = -99;
                        if (Math.random() < 0.12) nascer(k);
                        continue;
                    }
                    const b = origem[k] ? blocos.get(origem[k]!) : undefined;
                    if (!b || !b.ativo) { vidas[k] = 0; posicoes[k * 3 + 1] = -99; continue; }
                    posicoes[k * 3 + 1] += velocidades[k] * 60 * dt * 0.12;
                }
                geometriaParticulas.attributes.position.needsUpdate = true;
            }
            controles.update();
            compositor.render();
            rotulos.render(scene, camera);
            afastarRotulos(
                ordemDosRotulos.valor
                    .map((sigla) => blocos.get(sigla))
                    .filter((b): b is Bloco => b !== undefined && b.rotulo.visible)
                    .map((b) => b.elemento),
            );
        });

        cena.current = { blocos, controles, fixar, reduzido, ufSelecionada, ordemDosRotulos, pintada: { valor: false } };

        return () => {
            renderer.setAnimationLoop(null);
            observador.disconnect();
            renderer.domElement.removeEventListener("pointerdown", aoBaixar);
            renderer.domElement.removeEventListener("pointermove", aoMover);
            renderer.domElement.removeEventListener("pointerleave", aoSair);
            renderer.domElement.removeEventListener("click", aoClicar);
            controles.dispose();
            for (const b of blocos.values()) {
                b.malha.geometry.dispose();
                b.malha.material.dispose();
                b.arestas.geometry.dispose();
                b.arestas.material.dispose();
                b.elemento.remove();
            }
            geometriaParticulas.dispose();
            materialParticulas.dispose();
            for (const d of descartaveis) d.dispose();
            compositor.dispose();
            renderer.dispose();
            renderer.domElement.remove();
            rotulos.domElement.remove();
            cena.current = null;
        };
    }, [dados, semWebGL]);

    // --- alvos do mês, métrica, região e UF ---
    useEffect(() => {
        const c = cena.current;
        if (!c) return;
        c.reduzido.valor = movimentoReduzido;
        c.ufSelecionada.valor = uf;

        const maximo = maximoDaMetrica(dados, metrica);
        const ordem = ufsOrdenadas(dados, metrica, mes, regiao);
        const comRotulo = new Set(ordem.slice(0, ROTULOS).map((u) => u.sigla));
        if (uf) comRotulo.add(uf);
        // a UF selecionada fica no lugar; as outras, na ordem do ranking, desviam dela
        c.ordemDosRotulos.valor = [...(uf ? [uf] : []), ...[...comRotulo].filter((s) => s !== uf)];

        for (const b of c.blocos.values()) {
            const serie = dados.porUf[b.sigla];
            const valor = serie ? valorDaMetrica(serie, metrica, mes) : null;
            const variacao = serie?.variacao[mes] ?? null;
            b.ativo = !regiao || serie?.regiao === regiao;
            b.alturaAlvo = alturaDoBloco(valor, maximo);
            b.corAlvo.set(corDaVariacao(variacao));
            b.peso = serie?.gasto[mes] ?? 0;
            b.malha.material.opacity = b.ativo ? 1 : 0.18;
            b.arestas.material.opacity = b.ativo ? (uf === b.sigla ? 1 : 0.6) : 0.1;
            b.arestas.material.color.set(uf === b.sigla ? 0xeceef0 : 0x62676e);
            b.rotulo.visible = b.ativo && comRotulo.has(b.sigla);
            b.elemento.classList.toggle("maquete-rotulo-selecionado", uf === b.sigla);
            if (b.rotulo.visible) escreverRotulo(b.elemento, b.sigla, moeda(valor), variacao);
        }
        if (!c.pintada.valor || movimentoReduzido) c.fixar();
        c.pintada.valor = true;
    }, [dados, mes, metrica, regiao, uf, movimentoReduzido]);

    // rotação automática só até o primeiro arrasto, e nunca com movimento reduzido
    useEffect(() => {
        const c = cena.current;
        if (c) c.controles.autoRotate = !movimentoReduzido;
    }, [movimentoReduzido, dados]);

    if (semWebGL) {
        return (
            <div role="note" className="flex h-full min-h-[430px] items-center justify-center rounded-2xl bg-background p-6 text-center text-300 text-muted-foreground">
                Seu navegador não mostra 3D. Os números estão nos cartões, no ranking e na série.
            </div>
        );
    }
    return (
        <div
            ref={palco}
            className="relative h-full min-h-[430px] overflow-hidden rounded-2xl"
            style={{ background: "radial-gradient(ellipse at 50% 60%, #121419 0%, #08090B 70%)" }}
        />
    );
}

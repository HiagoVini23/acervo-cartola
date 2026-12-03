// Ordem de exibição das competições e sigla usada nos cards
const TIPOS = [
    { id: 'liga', sigla: 'LC' },
    { id: 'liga-corridos', sigla: 'PC' },
    { id: 'copa', sigla: 'CP' }
];

const icone = tipo => `figures/${tipo}.png`;
const nomeTipo = tipo => window.dataManager.formatarTipo(tipo);
const ordemTipo = tipo => TIPOS.findIndex(t => t.id === tipo);

let ranking = [];
let filtro = 'geral';

async function carregarDados() {
    try {
        const jogadores = await window.dataManager.loadData();
        montarPagina(jogadores);
    } catch (error) {
        document.querySelector('.app').innerHTML =
            '<p class="erro">Erro ao carregar os dados dos jogadores.</p>';
    }
}

function montarPagina(jogadores) {
    const conquistas = jogadores.flatMap(j => j.trofeus.map(t => ({ ...t, jogador: j })));
    const anos = [...new Set(conquistas.map(c => c.ano))].sort((a, b) => b - a);
    const campeoesDoAno = ano => conquistas
        .filter(c => c.ano === ano)
        .sort((a, b) => ordemTipo(a.tipo) - ordemTipo(b.tipo));

    // Pontos (LC 3, PC 2, CP 1) só ordenam, não aparecem na tela.
    // Desempate: mais Ligas Clássicas, depois título mais recente
    ranking = jogadores.map(j => {
        const cont = Object.fromEntries(TIPOS.map(t => [t.id, j.trofeus.filter(x => x.tipo === t.id).length]));
        const pontos = window.dataManager.calcularPontuacao(j.trofeus);
        const ultimo = Math.max(...j.trofeus.map(t => t.ano));
        return { ...j, cont, pontos, ultimo };
    }).sort((a, b) => b.pontos - a.pontos || b.cont.liga - a.cont.liga || b.ultimo - a.ultimo);

    document.getElementById('resumo').textContent =
        `${anos.length} temporadas de história · ${conquistas.length} títulos`;

    renderizarTemporada(anos[0], campeoesDoAno(anos[0]));
    renderizarGrade();
    renderizarTimeline(anos, campeoesDoAno);
}

function renderizarTemporada(ano, conquistas) {
    document.getElementById('tit-temporada').textContent = `Campeões de ${ano}`;
    document.getElementById('carrossel').innerHTML = conquistas.map(c => {
        const total = c.jogador.trofeus.length;
        return `
            <div class="slide">
                <img class="fundo" src="${icone(c.tipo)}" alt="">
                <div class="comp"><img src="${icone(c.tipo)}" alt="">${nomeTipo(c.tipo)}</div>
                <div class="quem">
                    <img class="escudo" src="${c.jogador.imagem_escudo}" alt="Escudo do ${c.jogador.nome}">
                    <div><strong>${c.jogador.nome}</strong><small>${total} título${total > 1 ? 's' : ''} na carreira</small></div>
                </div>
            </div>`;
    }).join('');
}

function renderizarGrade() {
    document.getElementById('filtros').innerHTML = [{ id: 'geral' }, ...TIPOS].map(f => `
        <button class="filtro ${f.id === filtro ? 'ativo' : ''}" data-filtro="${f.id}">
            ${f.id === 'geral' ? 'Todos' : `<img src="${icone(f.id)}" alt="">${nomeTipo(f.id)}`}
        </button>`).join('');

    const lista = filtro === 'geral'
        ? ranking
        : ranking.filter(j => j.cont[filtro]).sort((a, b) => b.cont[filtro] - a.cont[filtro]);
    const tiposVisiveis = filtro === 'geral' ? TIPOS : TIPOS.filter(t => t.id === filtro);

    document.getElementById('grade').innerHTML = lista.map((j, i) => `
        <button class="jog" data-jogador="${j.nome}">
            <span class="pos ${i < 3 ? 'o' + (i + 1) : ''}">${i + 1}º</span>
            <img class="escudo" src="${j.imagem_escudo}" alt="Escudo do ${j.nome}" loading="lazy">
            <strong>${j.nome}</strong>
            <div class="contagem">${tiposVisiveis.map(t => `
                <span class="${j.cont[t.id] ? '' : 'zero'}"><img src="${icone(t.id)}" alt="${nomeTipo(t.id)}">${j.cont[t.id]}<small>${t.sigla}</small></span>`).join('')}
            </div>
        </button>`).join('');
}

function renderizarTimeline(anos, campeoesDoAno) {
    document.getElementById('timeline').innerHTML = anos.map(ano => `
        <div class="ano">
            <div class="ano-bolha">${ano}</div>
            <div class="titulos">${campeoesDoAno(ano).map(c => `
                <div class="titulo">
                    <img class="t" src="${icone(c.tipo)}" alt="${nomeTipo(c.tipo)}">
                    <img class="escudo e" src="${c.jogador.imagem_escudo}" alt="" loading="lazy">
                    <strong>${c.jogador.nome}</strong>
                    <small>${TIPOS[ordemTipo(c.tipo)].sigla}</small>
                </div>`).join('')}
            </div>
        </div>`).join('');
}

// Bottom sheet com o histórico do jogador
const veu = document.getElementById('veu');
const sheet = document.getElementById('sheet');

function abrirJogador(nome) {
    const j = ranking.find(x => x.nome === nome);
    const pos = ranking.indexOf(j) + 1;
    const trofeus = [...j.trofeus].sort((a, b) => b.ano - a.ano || ordemTipo(a.tipo) - ordemTipo(b.tipo));

    document.getElementById('sheet-conteudo').innerHTML = `
        <div class="sheet-cab">
            <img class="escudo" src="${j.imagem_escudo}" alt="Escudo do ${j.nome}">
            <div><strong>${j.nome}</strong><small>${pos}º no ranking · ${j.trofeus.length} título${j.trofeus.length > 1 ? 's' : ''}</small></div>
        </div>
        ${trofeus.map(t => `
            <div class="hist"><img src="${icone(t.tipo)}" alt=""><span>${nomeTipo(t.tipo)}</span><b>${t.ano}</b></div>`).join('')}`;

    veu.classList.add('aberto');
    sheet.classList.add('aberto');
    document.body.classList.add('travado');
}

function fecharJogador() {
    veu.classList.remove('aberto');
    sheet.classList.remove('aberto');
    document.body.classList.remove('travado');
}

veu.addEventListener('click', fecharJogador);
document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharJogador(); });

// Arrastar pra baixo fecha, desde que o conteúdo do sheet esteja no topo
let toqueInicio = null;
sheet.addEventListener('touchstart', e => {
    if (sheet.scrollTop === 0) toqueInicio = e.touches[0].clientY;
}, { passive: true });
sheet.addEventListener('touchend', e => {
    if (toqueInicio !== null && e.changedTouches[0].clientY - toqueInicio > 60) fecharJogador();
    toqueInicio = null;
});

document.addEventListener('click', e => {
    const botaoFiltro = e.target.closest('[data-filtro]');
    if (botaoFiltro) {
        filtro = botaoFiltro.dataset.filtro;
        renderizarGrade();
        return;
    }
    const card = e.target.closest('[data-jogador]');
    if (card) abrirJogador(card.dataset.jogador);
});

const btnTopo = document.getElementById('btn-topo');
window.addEventListener('scroll', () => {
    btnTopo.classList.toggle('show', window.scrollY > 300);
}, { passive: true });
btnTopo.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

document.addEventListener('DOMContentLoaded', carregarDados);

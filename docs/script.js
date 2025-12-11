// =========================================================
// 1. SELEÇÃO DOS ELEMENTOS HTML
// =========================================================

const tabButtons = document.querySelectorAll('.tab-btn');
const listaHtml = document.getElementById('listaDeItens');
const calendarioView = document.getElementById('calendario-view');
const inputArea = document.getElementById('input-area');
const calendarContainer = document.getElementById('calendar-container');

// Variáveis dinâmicas para inputs (serão redefinidas)
let inputPrincipal = null;
let botaoAdicionar = null;

// Variáveis de Estado
const CHAVE_ARMAZENAMENTO = 'gerenciadorAbas'; 
let listaDeItens = []; 
let tipoItem = 'tarefas'; // Aba ativa inicial
let dataSelecionada = null; 
let dataAtual = new Date(); 
let notaSendoEditada = null; // ID da nota para o modo de edição

// =========================================================
// 2. FUNÇÕES DE PERSISTÊNCIA (SALVAR/CARREGAR)
// =========================================================

function salvarItens() {
    localStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(listaDeItens));
}

function carregarItens() {
    const listaSalva = localStorage.getItem(CHAVE_ARMAZENAMENTO);
    listaDeItens = JSON.parse(listaSalva) || [];
    mudarAba('tarefas'); // Inicia na aba de tarefas
}

// =========================================================
// 3. FUNÇÕES DE NAVEGAÇÃO E LAYOUT (ABAS)
// =========================================================

function mudarAba(aba) {
    tipoItem = aba;
    notaSendoEditada = null; // Reseta o modo de edição ao mudar de aba

    // 1. Alternar classes dos botões
    tabButtons.forEach(btn => btn.classList.remove('active'));
    document.querySelector(`.tab-btn[data-tab="${aba}"]`).classList.add('active');

    // 2. Controlar visibilidade
    listaHtml.style.display = 'block';
    inputArea.style.display = (aba === 'calendario') ? 'none' : 'flex';
    calendarioView.style.display = (aba === 'calendario') ? 'block' : 'none';

    // 3. Renderizar o conteúdo
    if (aba === 'calendario') {
        renderizarCalendario();
        // Na aba calendário, mostra só eventos
        renderizarItensNaTela('evento');
    } else {
        renderizarInputArea();
        renderizarItensNaTela(aba);
    }
}

function renderizarInputArea() {
    inputArea.innerHTML = ''; // Limpa a área
    
    // Inputs para Tarefas
    if (tipoItem === 'tarefas') {
        inputArea.innerHTML = `
            <input type="text" id="inputPrincipal" placeholder="Adicionar nova tarefa">
            <button id="adicionarItemBtn">Adicionar Tarefa</button>
        `;
    } 
    // Inputs para Notas (Permite título e conteúdo longo)
    else if (tipoItem === 'notas') {
         inputArea.innerHTML = `
            <input type="text" id="tituloNota" placeholder="Título da Anotação (Opcional)">
            <textarea id="conteudoNota" placeholder="Escreva seu texto/anotação longa aqui..."></textarea>
            <button id="adicionarItemBtn">Salvar Nota</button>
        `;
    }

    // Reinicializa os listeners e as variáveis
    botaoAdicionar = document.getElementById('adicionarItemBtn');
    if (botaoAdicionar) {
        botaoAdicionar.onclick = handleAdicionar;
    }
}

// =========================================================
// 4. FUNÇÕES DE AÇÃO GERAIS
// =========================================================

function adicionarNovoItem(titulo, conteudo = '', dataEvento = null) {
    // Lógica para obter valores de Notas
    if (tipoItem === 'notas') {
        titulo = document.getElementById('tituloNota').value.trim() || 'Nova Anotação';
        conteudo = document.getElementById('conteudoNota').value.trim();
        if (!conteudo) return;
    }
    
    // Lógica para obter valores de Tarefas/Evento
    if (tipoItem === 'tarefas' || tipoItem === 'evento') {
        inputPrincipal = document.getElementById('inputPrincipal');
        titulo = inputPrincipal.value.trim();
        if (!titulo) return;
    }

    const novoItem = {
        id: Date.now(),
        titulo: titulo,
        conteudo: conteudo,
        dataEvento: dataEvento,
        tipo: tipoItem, 
        status: 'pendente'
    };

    listaDeItens.push(novoItem);
    salvarItens(); 
    
    // Limpeza e Atualização
    if (inputPrincipal) inputPrincipal.value = '';
    if (document.getElementById('conteudoNota')) document.getElementById('conteudoNota').value = '';
    if (document.getElementById('tituloNota')) document.getElementById('tituloNota').value = '';

    renderizarCalendario();
    renderizarItensNaTela(tipoItem);
}

function handleAdicionar() {
    // Se a nota estiver sendo editada, chama a função de atualização
    if (tipoItem === 'notas' && notaSendoEditada) {
        atualizarNotaExistente();
    } 
    // Se estiver adicionando Tarefa ou uma nova Nota, chama a função padrão
    else if (tipoItem === 'tarefas' || tipoItem === 'notas') {
        adicionarNovoItem();
    }
}

function atualizarNotaExistente() {
    if (!notaSendoEditada) return;

    const tituloNovo = document.getElementById('tituloNota').value.trim() || 'Nova Anotação';
    const conteudoNovo = document.getElementById('conteudoNota').value.trim();

    if (!conteudoNovo) {
        alert("O conteúdo da nota não pode ser vazio.");
        return;
    }
    
    const indice = listaDeItens.findIndex(item => item.id === notaSendoEditada);
    if (indice !== -1) {
        listaDeItens[indice].titulo = tituloNovo;
        listaDeItens[indice].conteudo = conteudoNovo;
    }

    salvarItens();
    
    // Limpa o estado de edição
    document.getElementById('tituloNota').value = '';
    document.getElementById('conteudoNota').value = '';
    botaoAdicionar.textContent = 'Salvar Nota';
    botaoAdicionar.onclick = handleAdicionar;
    notaSendoEditada = null;

    renderizarItensNaTela('notas');
}

function toggleStatus(id) {
    const item = listaDeItens.find(item => item.id === id);
    if (item && item.tipo !== 'notas') { 
        item.status = item.status === 'pendente' ? 'concluido' : 'pendente';
        salvarItens(); 
        // Se estiver na aba calendário, re-renderiza calendário e lista de eventos
        if (tipoItem === 'calendario') {
             renderizarCalendario();
             renderizarItensNaTela('evento');
        } else {
             renderizarItensNaTela(tipoItem); 
        }
    }
}

function excluirItem(id) {
    listaDeItens = listaDeItens.filter(item => item.id !== id);
    salvarItens(); 
    
    if (tipoItem === 'calendario') {
        renderizarCalendario();
        renderizarItensNaTela('evento');
    } else {
        renderizarItensNaTela(tipoItem); 
    }
}

// =========================================================
// 5. FUNÇÕES DE RENDERIZAÇÃO DA LISTA
// =========================================================

function renderizarItensNaTela(tipoVisualizado) {
    // Filtra: se for Tarefas ou Notas, mostra apenas o seu tipo.
    // Se for Calendário, mostra apenas Eventos.
    const listaFiltrada = listaDeItens.filter(item => item.tipo === tipoVisualizado);
    
    listaHtml.innerHTML = ''; 

    // Ordenação: Pendentes primeiro, depois concluídos.
    const itensOrdenados = listaFiltrada.sort((a, b) => {
        if (a.status === 'concluido' && b.status !== 'concluido') return 1;
        if (a.status !== 'concluido' && b.status === 'concluido') return -1;
        return 0;
    });

    itensOrdenados.forEach(item => {
        const novoItemLista = document.createElement('li');
        // Usa `item.tipo` (tarefas, notas, evento) como classe
        novoItemLista.classList.add(`tipo-${item.tipo}`);

        if (item.status === 'concluido') {
            novoItemLista.classList.add('concluida');
        }

        const spanTexto = document.createElement('span');
        spanTexto.classList.add('task-text'); 
        
        let prefixo = '';

        if (item.tipo === 'tarefas') {
            prefixo = ''; // Não usa prefixo na checklist
            spanTexto.innerHTML = `${item.titulo}`;
        } else if (item.tipo === 'notas') {
            prefixo = item.titulo;
            spanTexto.innerHTML = `<strong>${prefixo}</strong><br><small class="content-text">${item.conteudo}</small>`;
            
            // Adiciona o listener para carregar a nota para edição
            spanTexto.addEventListener('click', function() {
                carregarNotaParaEdicao(item); 
            });
        } else if (item.tipo === 'evento') {
            const dataFmt = new Date(item.dataEvento + 'T00:00:00').toLocaleDateString('pt-BR');
            prefixo = `Evento (${dataFmt}): `;
            spanTexto.innerHTML = `<strong>${prefixo}</strong>${item.titulo}`;
        }
        
        // Clicáveis para status (apenas Tarefas e Eventos)
        if (item.tipo !== 'notas') {
            spanTexto.addEventListener('click', function() {
                toggleStatus(item.id); 
            });
        }

        const botaoExcluir = document.createElement('button');
        botaoExcluir.textContent = 'X';
        botaoExcluir.classList.add('delete-btn');
        botaoExcluir.onclick = () => excluirItem(item.id); 

        novoItemLista.appendChild(spanTexto);
        novoItemLista.appendChild(botaoExcluir);
        listaHtml.appendChild(novoItemLista);
    });
}

// =========================================================
// 6. LÓGICA DO CALENDÁRIO
// =========================================================

function renderizarCalendario() {
    calendarContainer.innerHTML = '';
    
    const nomeMeses = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    const nomeDias = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    const mes = dataAtual.getMonth();
    const ano = dataAtual.getFullYear();
    const primeiroDia = new Date(ano, mes, 1).getDay(); 
    const ultimoDia = new Date(ano, mes + 1, 0).getDate(); 

    const header = document.createElement('div');
    header.classList.add('calendar-header');
    header.innerHTML = `
        <button id="prevMonth" onclick="mudarMes(-1)">&#9664;</button>
        <h2>${nomeMeses[mes]} ${ano}</h2>
        <button id="nextMonth" onclick="mudarMes(1)">&#9654;</button>
    `;
    calendarContainer.appendChild(header);

    const grid = document.createElement('div');
    grid.classList.add('calendar-grid');

    nomeDias.forEach(day => {
        const dayHeader = document.createElement('div');
        dayHeader.classList.add('day-header');
        dayHeader.textContent = day;
        grid.appendChild(dayHeader);
    });

    for (let i = 0; i < primeiroDia; i++) {
        grid.appendChild(document.createElement('div'));
    }

    for (let dia = 1; dia <= ultimoDia; dia++) {
        const dataCompleta = new Date(ano, mes, dia);
        const diaElemento = document.createElement('div');
        diaElemento.classList.add('calendar-day');
        diaElemento.textContent = dia;
        
        const dataString = dataCompleta.toISOString().split('T')[0];
        
        // Verifica eventos
        const eventosDoDia = listaDeItens.filter(item => 
            item.tipo === 'evento' && item.dataEvento === dataString
        );

        if (eventosDoDia.length > 0) {
            diaElemento.classList.add('has-event');
            // Adiciona as bolinhas coloridas (visual)
            if (eventosDoDia.some(e => e.status !== 'concluido')) {
                diaElemento.innerHTML += '<span class="event-dot"></span>';
            } else {
                diaElemento.innerHTML += '<span class="event-dot event-done"></span>';
            }
        }
        
        const hoje = new Date();
        if (dia === hoje.getDate() && mes === hoje.getMonth() && ano === hoje.getFullYear()) {
            diaElemento.classList.add('current-day');
        }

        diaElemento.addEventListener('click', () => selecionarData(dataCompleta, eventosDoDia));

        grid.appendChild(diaElemento);
    }
    
    calendarContainer.appendChild(grid);
}

window.mudarMes = function(offset) {
    dataAtual.setMonth(dataAtual.getMonth() + offset);
    renderizarCalendario();
}

function selecionarData(data, eventosDoDia) {
    const dataStringFmt = data.toLocaleDateString('pt-BR');
    
    // Muda para a ABA DE TAREFAS/INPUT para digitar o evento
    mudarAba('tarefas'); 

    // Define a data selecionada para uso na adição e muda o tipo
    dataSelecionada = data;
    tipoItem = 'evento'; 

    // Adapta a área de input para Evento
    inputArea.innerHTML = `
        <input type="text" id="inputPrincipal" placeholder="Evento para ${dataStringFmt}: Digite a descrição...">
        <button id="adicionarItemBtn">Agendar Evento</button>
    `;
    
    // Reconecta o listener para a função de Evento
    inputPrincipal = document.getElementById('inputPrincipal');
    botaoAdicionar = document.getElementById('adicionarItemBtn');
    botaoAdicionar.onclick = () => {
        const titulo = inputPrincipal.value.trim();
        if (titulo) {
            // Chama a função principal com o tipo "evento"
            adicionarNovoItem(titulo, '', dataSelecionada.toISOString().split('T')[0]);
            
            // Retorna ao modo Tarefas/Input padrão após adicionar
            mudarAba('tarefas'); 
        }
    };
    
    // Exibe os eventos do dia na lista (renderiza Eventos)
    renderizarItensNaTela('evento');
}

function carregarNotaParaEdicao(nota) {
    // 1. Garante que estamos na aba de notas
    if (tipoItem !== 'notas') {
        mudarAba('notas');
    }
    
    // 2. Preenche os campos de entrada
    document.getElementById('tituloNota').value = nota.titulo;
    document.getElementById('conteudoNota').value = nota.conteudo;
    
    // 3. Muda o botão para "Atualizar" e salva o ID da nota
    botaoAdicionar.textContent = 'Atualizar Nota';
    notaSendoEditada = nota.id;
    
    // 4. Temporariamente muda a função do botão para atualização
    botaoAdicionar.onclick = atualizarNotaExistente;

    alert(`Nota "${nota.titulo}" carregada para edição.`);
}

// =========================================================
// 7. INICIALIZAÇÃO E EVENTOS
// =========================================================

// Liga os botões de aba
tabButtons.forEach(btn => {
    btn.addEventListener('click', (e) => mudarAba(e.target.dataset.tab));
});

carregarItens();
const APP_ID = 'rorgQPUs6PZmz67rjBMhhC3whaGUnrHlMHwPBRum';
const REST_API_KEY = 'hCCYl24M3UH8SxKSBOtS5Xi51d5Pa7w6Hr22r0Fn';
const BASE_URL = 'https://parseapi.back4app.com/classes/Biblioteca';
const GOOGLE_BOOKS_API_BASE = 'https://www.googleapis.com/books/v1/volumes?q=';

Chart.defaults.color = '#e0e0e0';
Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.1)';

let generoChartInstance = null;
let editoraChartInstance = null;
let topAutoresChartInstance = null;
let letraInicialChartInstance = null;

function getHeaders(method = 'GET') {
    const headers = {
        'X-Parse-Application-Id': APP_ID,
        'X-Parse-REST-API-Key': REST_API_KEY
    };
    if (method === 'POST' || method === 'PUT') {
        headers['Content-Type'] = 'application/json';
    }
    return headers;
}

function renderizarGraficos(dados) {
    if (generoChartInstance) generoChartInstance.destroy();
    if (editoraChartInstance) editoraChartInstance.destroy();
    if (topAutoresChartInstance) topAutoresChartInstance.destroy();
    if (letraInicialChartInstance) letraInicialChartInstance.destroy();

    const contagemPorGenero = dados.reduce((acc, livro) => {
        const genero = livro.genero || 'N/A';
        acc[genero] = (acc[genero] || 0) + 1;
        return acc;
    }, {});

    const labelsGenero = Object.keys(contagemPorGenero);
    const dataGenero = Object.values(contagemPorGenero);

    generoChartInstance = new Chart(document.getElementById('generoChart').getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: labelsGenero,
            datasets: [{
                label: 'Livros por Gênero',
                data: dataGenero,
                backgroundColor: [
                    '#ff6384',
                    '#36a2eb',
                    '#ffcd56',
                    '#4bc0c0',
                    '#9966ff',
                    '#ff9f40'
                ],
                hoverOffset: 8
            }]
        },
        options: {
            responsive: true,
            aspectRatio: 1,
            plugins: {
                legend: { position: 'right' },
            }
        }
    });

    const contagemPorEditora = dados.reduce((acc, livro) => {
        const editora = livro.editora || 'N/A';
        acc[editora] = (acc[editora] || 0) + 1;
        return acc;
    }, {});

    const labelsEditora = Object.keys(contagemPorEditora);
    const dataEditora = Object.values(contagemPorEditora);

    editoraChartInstance = new Chart(document.getElementById('editoraChart').getContext('2d'), {
        type: 'bar',
        data: {
            labels: labelsEditora,
            datasets: [{
                label: 'Contagem de Livros',
                data: dataEditora,
                backgroundColor: '#36a2eb',
                borderColor: '#36a2eb',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: { y: { beginAtZero: true } }
        }
    });

    renderizarTopAutores(dados);

    renderizarLetraInicial(dados);
}

function renderizarTopAutores(dados) {
    const contagemAutores = dados.reduce((acc, livro) => {
        const autor = livro.autor || 'Desconhecido';
        acc[autor] = (acc[autor] || 0) + 1;
        return acc;
    }, {});

    const topAutoresArray = Object.entries(contagemAutores)
        .sort(([, countA], [, countB]) => countB - countA)
        .slice(0, 5);

    const labelsAutores = topAutoresArray.map(item => item[0]);
    const dataAutores = topAutoresArray.map(item => item[1]);

    topAutoresChartInstance = new Chart(document.getElementById('topAutoresChart').getContext('2d'), {
        type: 'bar',
        data: {
            labels: labelsAutores,
            datasets: [{
                label: 'Número de Livros',
                data: dataAutores,
                backgroundColor: '#ff9f40',
                borderColor: '#ff9f40',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            indexAxis: 'y',
            scales: { x: { beginAtZero: true } }
        }
    });
}

function renderizarLetraInicial(dados) {
    const generos = [...new Set(dados.map(l => l.genero || 'Outros'))];
    const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

    const contagem = {};
    letras.forEach(l => {
        contagem[l] = generos.reduce((acc, g) => {
            acc[g] = 0;
            return acc;
        }, {});
    });

    dados.forEach(livro => {
        const primeiraLetra = (livro.nome && livro.nome.trim()[0] || '').toUpperCase();
        const genero = livro.genero || 'Outros';
        if (letras.includes(primeiraLetra)) {
            contagem[primeiraLetra][genero]++;
        }
    });

    const baseColors = ['#1cc88a', '#4e73df', '#f6c23e', '#e74a3b', '#36b9cc'];

    const datasets = generos.map((genero, index) => {
        const dataForGenre = letras.map(letra => contagem[letra][genero]);
        const color = baseColors[index % baseColors.length];
        return {
            label: genero,
            data: dataForGenre,
            fill: true,
            backgroundColor: `${color}40`,
            borderColor: color,
            pointBackgroundColor: color,
            pointBorderColor: '#fff',
        };
    });

    letraInicialChartInstance = new Chart(document.getElementById('letraInicialChart').getContext('2d'), {
        type: 'radar',
        data: {
            labels: letras,
            datasets: datasets
        },
        options: {
            responsive: true,
            elements: { line: { borderWidth: 2 } },
            scales: {
                r: {
                    angleLines: { display: true, color: 'rgba(255, 255, 255, 0.2)' },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' },
                    pointLabels: { color: '#e0e0e0' },
                    suggestedMin: 0,
                    suggestedMax: 5
                }
            }
        }
    });
}

async function fetchLivros() {
    try {
        const response = await fetch(BASE_URL, {
            headers: getHeaders('GET')
        });

        const data = await response.json();
        const livros = data.results.map(item => ({
            id: item.objectId,
            nome: item.Nome,
            autor: item.Author,
            editora: item.Publisher,
            genero: item.genre
        }));

        renderizarGraficos(livros);
        listarLivros(livros);
    } catch (error) {
        console.error('Erro ao buscar livros:', error);
        alert('Erro ao carregar dados do Back-end. Verifique o console. (CORS ou Chaves)');
    }
}

function listarLivros(livros) {
    const listBody = document.getElementById('livros-list');
    listBody.innerHTML = '';

    livros.forEach(livro => {
        const cleanNome = livro.nome ? livro.nome.replace(/'/g, "\\'") : '';
        const cleanAutor = livro.autor ? livro.autor.replace(/'/g, "\\'") : '';
        const cleanEditora = livro.editora ? livro.editora.replace(/'/g, "\\'") : '';
        const cleanGenero = livro.genero ? livro.genero.replace(/'/g, "\\'") : '';

        const row = listBody.insertRow();
        row.innerHTML = `
            <td>${livro.nome}</td>
            <td>${livro.autor}</td>
            <td>${livro.editora}</td>
            <td>${livro.genero}</td>
            <td>
                <button class="btn btn-sm btn-warning me-2"
                    onclick="prepararEdicao('${livro.id}', '${cleanNome}', '${cleanAutor}', '${cleanEditora}', '${cleanGenero}')"><i class="fas fa-edit"></i></button>
                <button class="btn btn-sm btn-danger" onclick="deletarLivro('${livro.id}')"><i class="fas fa-trash"></i></button>
            </td>
        `;
    });
}

function prepararEdicao(id, nome, autor, editora, genero) {
    document.getElementById('livro-id').value = id;
    document.getElementById('nome').value = nome;
    document.getElementById('autor').value = autor;
    document.getElementById('editora').value = editora;
    document.getElementById('genero').value = genero;
    document.querySelector('#livro-form button[type="submit"]').innerHTML = '<i class="fas fa-edit"></i> Atualizar Livro';
}

document.getElementById('livro-form').addEventListener('submit', async function(e) {
    e.preventDefault();

    const id = document.getElementById('livro-id').value;

    const livroData = {
        Nome: document.getElementById('nome').value,
        Author: document.getElementById('autor').value,
        Publisher: document.getElementById('editora').value,
        genre: document.getElementById('genero').value,
    };

    let method = 'POST';
    let url = BASE_URL;

    if (id) {
        method = 'PUT';
        url = `${BASE_URL}/${id}`;
    }

    try {
        await fetch(url, {
            method: method,
            headers: getHeaders(method),
            body: JSON.stringify(livroData)
        });

        document.getElementById('livro-form').reset();
        document.getElementById('livro-id').value = '';
        document.querySelector('#livro-form button[type="submit"]').innerHTML = '<i class="fas fa-save"></i> Salvar Livro';
        fetchLivros();

    } catch (error) {
        console.error('Erro ao salvar livro:', error);
        alert('Erro ao salvar livro. Verifique o console.');
    }
});

async function deletarLivro(id) {
    if (!confirm('Tem certeza que deseja deletar este livro?')) return;

    try {
        await fetch(`${BASE_URL}/${id}`, {
            method: 'DELETE',
            headers: getHeaders('DELETE'),
        });

        fetchLivros();
    } catch (error) {
        console.error('Erro ao deletar livro:', error);
        alert('Erro ao deletar livro. Verifique o console.');
    }
}

document.getElementById('search-api-btn').addEventListener('click', async () => {
    const searchTerm = document.getElementById('api-search-term').value.trim();
    const resultsDiv = document.getElementById('api-results');
    resultsDiv.innerHTML = '<p class="text-secondary">Buscando...</p>';

    if (searchTerm === '') {
        resultsDiv.innerHTML = '<p class="text-secondary">Digite um termo de busca.</p>';
        return;
    }

    const url = `${GOOGLE_BOOKS_API_BASE}${encodeURIComponent(searchTerm)}&maxResults=5`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.items && data.items.length > 0) {
            let htmlContent = '<ul>';
            data.items.forEach(item => {
                const volumeInfo = item.volumeInfo;
                const title = volumeInfo.title || 'Sem título';
                const authors = volumeInfo.authors ? volumeInfo.authors.join(', ') : 'Autor Desconhecido';
                const publisher = volumeInfo.publisher || 'Editora Desconhecida';

                htmlContent += `
                    <li>
                        <strong>${title}</strong> por ${authors} (Editora: ${publisher})
                    </li>
                `;
            });
            htmlContent += '</ul>';
            resultsDiv.innerHTML = htmlContent;
        } else {
            resultsDiv.innerHTML = `<p class="text-secondary">Nenhum livro encontrado para "${searchTerm}".</p>`;
        }

    } catch (error) {
        console.error('Erro ao buscar na API do Google Books:', error);
        resultsDiv.innerHTML = '<p class="text-danger">Erro ao conectar com a API externa.</p>';
    }
});


document.addEventListener('DOMContentLoaded', fetchLivros);
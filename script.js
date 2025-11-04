const LATITUDE = 40.7128;
const LONGITUDE = -74.006;
const TIMEZONE = 'America/New_York';
const FORECAST_DAYS = 1;

const resultadoEl = document.getElementById('resultado');
const detalhesEl = document.getElementById('detalhes');
const dataReferenciaEl = document.getElementById('data-referencia');
const probabilidadeEl = document.getElementById('probabilidade');
const precipitacaoEl = document.getElementById('precipitacao');
const horarioPicoEl = document.getElementById('horario-pico');

async function carregarPrevisao() {
  try {
    const params = new URLSearchParams({
      latitude: LATITUDE.toString(),
      longitude: LONGITUDE.toString(),
      timezone: TIMEZONE,
      forecast_days: FORECAST_DAYS.toString(),
      daily: 'precipitation_sum,precipitation_probability_max',
      hourly: 'precipitation_probability',
    });

    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);

    if (!response.ok) {
      throw new Error(`Erro ${response.status}: não foi possível obter a previsão.`);
    }

    const data = await response.json();
    const daily = data.daily;
    const hourly = data.hourly;

    if (!daily || !hourly) {
      throw new Error('Dados incompletos recebidos do serviço meteorológico.');
    }

    const todayIndex = 0;
    const precipitationSum = daily.precipitation_sum?.[todayIndex] ?? null;
    const precipitationProbabilityMax = daily.precipitation_probability_max?.[todayIndex] ?? null;

    const hourlyProbabilities = hourly.precipitation_probability ?? [];
    const hourlyTimes = hourly.time ?? [];

    const { peakProbability, peakTime } = encontrarPico(hourlyProbabilities, hourlyTimes);

    atualizarDataReferencia(daily.time?.[todayIndex]);
    atualizarDetalhes(precipitationProbabilityMax, precipitationSum, peakProbability, peakTime);
    atualizarResultado(precipitationProbabilityMax, precipitationSum);
  } catch (error) {
    exibirErro(error);
  }
}

function encontrarPico(probabilidades, horarios) {
  if (!probabilidades.length || !horarios.length) {
    return { peakProbability: null, peakTime: null };
  }

  let peakProbability = -Infinity;
  let peakTime = null;

  for (let i = 0; i < probabilidades.length; i += 1) {
    const prob = probabilidades[i];
    if (typeof prob !== 'number') {
      continue;
    }

    if (prob > peakProbability) {
      peakProbability = prob;
      peakTime = horarios[i];
    }
  }

  if (!Number.isFinite(peakProbability) || peakProbability < 0) {
    return { peakProbability: null, peakTime: null };
  }

  return { peakProbability, peakTime };
}

function atualizarDataReferencia(dateString) {
  if (!dateString) {
    dataReferenciaEl.textContent = 'hoje';
    return;
  }

  const date = new Date(dateString);
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);

  dataReferenciaEl.textContent = formatted;
}

function atualizarDetalhes(probabilidade, precipitacao, picoProb, picoHorario) {
  const probabilidadeFormatada =
    typeof probabilidade === 'number' && probabilidade >= 0
      ? `${probabilidade.toFixed(0)}%`
      : 'dados indisponíveis';

  const precipitacaoFormatada =
    typeof precipitacao === 'number' && precipitacao >= 0
      ? `${precipitacao.toFixed(1)} mm`
      : 'dados indisponíveis';

  let picoFormatado = 'dados indisponíveis';
  if (typeof picoProb === 'number' && picoProb >= 0 && picoHorario) {
    const horario = new Date(picoHorario);
    picoFormatado = `${picoProb.toFixed(0)}% às ${horario.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: TIMEZONE,
    })}`;
  }

  probabilidadeEl.textContent = probabilidadeFormatada;
  precipitacaoEl.textContent = precipitacaoFormatada;
  horarioPicoEl.textContent = picoFormatado;

  detalhesEl.hidden = false;
}

function atualizarResultado(probabilidade, precipitacao) {
  limparStatusAnterior();

  const precipMm = typeof precipitacao === 'number' ? precipitacao : 0;
  const probPercent = typeof probabilidade === 'number' ? probabilidade : 0;

  const vaiChover = precipMm >= 0.5 || probPercent >= 40;

  const statusEl = document.createElement('div');
  statusEl.classList.add('status');
  statusEl.classList.add(vaiChover ? 'chuva' : 'sem-chuva');

  const titulo = document.createElement('strong');
  titulo.textContent = vaiChover
    ? 'Provavelmente vai chover hoje.'
    : 'Não há indicação de chuva significativa hoje.';

  const descricao = document.createElement('p');
  descricao.textContent = `Chance máxima de chuva: ${probabilidadeEl.textContent}. Precipitação estimada: ${precipitacaoEl.textContent}.`;

  statusEl.appendChild(titulo);
  statusEl.appendChild(descricao);
  resultadoEl.appendChild(statusEl);
}

function exibirErro(error) {
  console.error(error);
  limparStatusAnterior();

  const statusEl = document.createElement('div');
  statusEl.classList.add('status', 'erro');

  const titulo = document.createElement('strong');
  titulo.textContent = 'Não foi possível obter a previsão.';

  const descricao = document.createElement('p');
  descricao.textContent = 'Tente atualizar a página em alguns instantes.';

  statusEl.appendChild(titulo);
  statusEl.appendChild(descricao);
  resultadoEl.appendChild(statusEl);
}

function limparStatusAnterior() {
  resultadoEl.innerHTML = '';
}

carregarPrevisao();

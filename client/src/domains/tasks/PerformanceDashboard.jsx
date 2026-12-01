import { FiActivity, FiCheckCircle, FiCalendar, FiLayers, FiFlag, FiTarget, FiRepeat, FiZap, FiAward, FiStar, FiTrendingUp, FiTrendingDown, FiAlertTriangle, FiAlertCircle, FiCheck, FiClock, FiInbox, FiBarChart2 } from 'react-icons/fi';
import TypeIcon from '../task-types/icons.jsx';
import { buildHabits } from './model/habits.js';
import { buildActivity, buildFocus, buildHabitInsights, buildThemes } from './model/insights.js';

const weekdayShort = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const weekdayLong = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const statusLabel = { done: 'feito', missed: 'não feito', pending: 'hoje, em aberto', off: 'fora da programação', partial: 'parte feita' };
const priorityLabel = { 1: 'Alta', 2: 'Média', 3: 'Baixa' };
const shown = value => value === null || value === undefined ? '—' : `${value}%`;
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
const shortDate = iso => iso.split('-').reverse().slice(0, 2).join('/');
const decimal = value => value.toLocaleString('pt-BR');
// Linhas por lista para caber sem rolar; o resto vira "E mais N".
const ROWS = 4;
const fit = list => list.length > ROWS ? list.slice(0, ROWS - 1) : list;

function habitSchedule(habit) {
  if (habit.recurrence !== 'weekly' || habit.recurrence_days.length === 7) return 'Todo dia';
  return [...habit.recurrence_days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(day => weekdayShort[day]).join(' · ');
}

// Faixa de cor: boa a partir de 70%, média de 40% a 69%, baixa abaixo.
const scoreTone = value => value === null || value === undefined ? 'none' : value >= 70 ? 'good' : value >= 40 ? 'fair' : 'low';

// Prazo de uma pendência em texto curto: "há 3 dias", "Hoje 14:00", "Amanhã", "Sex 27".
function dueLabel(item) {
  if (item.days === null) return 'Sem data';
  if (item.days < 0) return `há ${plural(-item.days, 'dia', 'dias')}`;
  if (item.days === 0) return item.due_time ? `Hoje ${item.due_time}` : 'Hoje';
  if (item.days === 1) return 'Amanhã';
  const date = new Date(`${item.due}T12:00:00`);
  return `${weekdayShort[date.getDay()]} ${date.getDate()}`;
}

// Variação com seta e cor; `unit` é " pts" (pontos percentuais) ou "%".
function Delta({ value, label, unit = ' pts' }) {
  if (value === null || value === undefined) return <span className="dash-delta is-flat">sem comparação</span>;
  const Icon = value > 0 ? FiTrendingUp : value < 0 ? FiTrendingDown : FiActivity;
  return <span className={`dash-delta ${value === 0 ? 'is-flat' : value > 0 ? 'is-up' : 'is-down'}`}>
    <Icon aria-hidden="true" />{value > 0 ? '+' : ''}{value}{unit}{label ? <small> {label}</small> : null}
  </span>;
}

// Minigráfico de barras dos cartões de indicador.
function Spark({ values }) {
  const max = Math.max(1, ...values);
  return <span className="dash-spark" aria-hidden="true">
    {values.map((value, index) => <i key={index} className={index === values.length - 1 ? 'is-last' : ''} style={{ height: `${Math.max(6, value / max * 100)}%` }} />)}
  </span>;
}

function Kpi({ Icon, label, value, detail, tone = 'accent', spark }) {
  return <article className={`dash-kpi tone-${tone}`}>
    <div className="dash-kpi-head"><span className="dash-kpi-icon"><Icon aria-hidden="true" /></span><span>{label}</span></div>
    <div className="dash-kpi-main"><strong>{value}</strong>{spark}</div>
    <div className="dash-kpi-detail">{detail}</div>
  </article>;
}

function Card({ id, title, subtitle, Icon, action, children }) {
  return <section className={`dash-card dash-${id}`} aria-labelledby={`dash-${id}-title`}>
    <header className="dash-card-head">
      <span className="dash-card-icon"><Icon aria-hidden="true" /></span>
      <div className="dash-card-title"><h2 id={`dash-${id}-title`}>{title}</h2>{subtitle && <p title={subtitle}>{subtitle}</p>}</div>
      {action && <div className="dash-card-action">{action}</div>}
    </header>
    <div className="dash-card-body">{children}</div>
  </section>;
}

function Empty({ Icon, title, detail }) {
  return <div className="dash-empty"><Icon aria-hidden="true" /><p>{title}</p><span>{detail}</span></div>;
}

export default function PerformanceDashboard({ tasks, now, loading }) {
  if (loading) return <section className="performance-view dash-view" aria-busy="true"><div className="empty-state" role="status">Carregando indicadores…</div></section>;

  const habits = buildHabits(tasks, now);
  const habitInsights = buildHabitInsights(habits);
  const focus = buildFocus(tasks, now);
  const activity = buildActivity(tasks, now);
  const themes = buildThemes(tasks, now);

  const overdueItems = focus.items.filter(item => item.overdue);
  const avgDelay = overdueItems.length ? Math.round(overdueItems.reduce((sum, item) => sum - item.days, 0) / overdueItems.length * 10) / 10 : 0;
  const chartMax = Math.max(1, ...activity.series.map(week => week.total));
  // Fatias da rosca de temas (concluídas nos últimos 28 dias).
  let angle = 0;
  const slices = themes.themes.filter(theme => theme.done).map(theme => {
    const from = angle;
    angle += theme.done / Math.max(1, themes.done) * 360;
    return `${theme.color} ${from}deg ${angle}deg`;
  });

  return <section className="performance-view dash-view" aria-label="Dashboard de desempenho">
    <header className="dash-header">
      <div className="dash-identity"><span className="insights-header-icon"><FiActivity aria-hidden="true" /></span><div><h1>Desempenho</h1><p>Suas tarefas e hábitos nas últimas 12 semanas</p></div></div>
    </header>

    <div className="dash-kpis">
      <Kpi Icon={FiCheckCircle} label="Concluídas em 4 semanas" tone="success" value={activity.recent}
        spark={<Spark values={activity.series.map(week => week.total)} />}
        detail={<Delta value={activity.change} unit="%" label="vs. 4 anteriores" />} />
      <Kpi Icon={FiZap} label="Dias seguidos" tone="warm" value={activity.streak}
        detail={<>Recorde <b>{activity.best}</b> · {shown(activity.activeRate)} dias ativos</>} />
      <Kpi Icon={FiRepeat} label="Hábitos" tone={scoreTone(habits.consistency) === 'low' ? 'warm' : 'success'} value={shown(habits.consistency)}
        spark={<Spark values={activity.series.map(week => week.habits)} />}
        detail={<><Delta value={habitInsights.delta} label="vs. 2 semanas antes" /></>} />
      <Kpi Icon={FiAlertCircle} label="Atrasadas" tone={focus.overdue ? 'danger' : 'success'} value={focus.overdue}
        detail={focus.overdue ? <>Atraso médio <b>{decimal(avgDelay)} {avgDelay === 1 ? 'dia' : 'dias'}</b></> : 'Nada passou do prazo'} />
      <Kpi Icon={FiInbox} label="Próximos 7 dias" tone="accent" value={focus.today + focus.soon}
        detail={<><b>{focus.today}</b> para hoje · <b>{focus.high}</b> de alta prioridade</>} />
    </div>

    <div className="dash-grid">
      <Card id="activity" Icon={FiBarChart2} title="Atividade por semana" subtitle="Concluídas: pontuais pelo prazo e hábitos pelo dia"
        action={<div className="dash-legend"><span><i className="is-tasks" />Pontuais</span><span><i className="is-habits" />Hábitos</span><span><i className="is-average" />Média</span></div>}>
        <div className="dash-chart" role="img" aria-label={`Concluídas por semana nas últimas ${activity.weeks} semanas; média de ${decimal(activity.average)} por semana`}>
          <div className="dash-chart-plot">
            {activity.average > 0 && <span className="dash-chart-average" style={{ bottom: `${activity.average / chartMax * 100}%` }}><b>{decimal(activity.average)}</b></span>}
            {activity.series.map(week => <div key={week.start} className={`dash-chart-col${week.current ? ' is-current' : ''}`}
              title={`${shortDate(week.start)} a ${shortDate(week.end)}: ${week.tasks} pontuais, ${week.habits} hábitos`}>
              <span className="dash-chart-value">{week.total || ''}</span>
              <div className="dash-chart-stack" style={{ height: `${week.total / chartMax * 100}%` }}>
                <i className="is-tasks" style={{ flexGrow: week.tasks }} />
                <i className="is-habits" style={{ flexGrow: week.habits }} />
              </div>
            </div>)}
          </div>
          <div className="dash-chart-axis">{activity.series.map(week => <span key={week.start} className={week.current ? 'is-current' : ''}>{week.current ? 'Agora' : shortDate(week.start)}</span>)}</div>
        </div>
        <p className="dash-foot">
          {activity.bestWeek && <span><FiStar aria-hidden="true" />Melhor semana: <b>{activity.bestWeek.total}</b> ({shortDate(activity.bestWeek.start)})</span>}
          {activity.bestWeekday && <span><FiCalendar aria-hidden="true" />Dia mais forte: <b>{weekdayLong[activity.bestWeekday.index]}</b> ({decimal(activity.bestWeekday.average)}/dia)</span>}
          <span><FiCheck aria-hidden="true" />Total: <b>{activity.total}</b> em {activity.weeks} semanas</span>
        </p>
      </Card>

      <Card id="focus" Icon={FiTarget} title="Foco agora" subtitle={`Atrasadas, hoje e próximos 7 dias${focus.later ? ` · ${focus.later} depois` : ''}`}
        action={<span className={`dash-pill${focus.overdue ? ' is-danger' : ''}`}>{plural(focus.items.length, 'pendência', 'pendências')}</span>}>
        {!focus.items.length ? <Empty Icon={FiCheckCircle} title="Tudo em dia." detail="Nada pendente para os próximos 7 dias." /> : <ul className="dash-list">
          {fit(focus.items).map(item => <li key={item.id} className={`dash-focus-row is-${item.group}`} style={{ '--row-color': item.color }}>
            <span className="dash-row-icon"><TypeIcon icon={item.icon} name={item.type} /></span>
            <div className="dash-row-name"><strong title={item.title}>{item.title}</strong><span>{item.type} · <em className={`dash-priority priority-${item.priority}`}><FiFlag aria-hidden="true" />{priorityLabel[item.priority] || '—'}</em></span></div>
            <span className="dash-due">{item.overdue ? <FiAlertCircle aria-hidden="true" /> : <FiClock aria-hidden="true" />}{dueLabel(item)}</span>
          </li>)}
          {focus.items.length > ROWS && <li className="dash-more">E mais {plural(focus.items.length - ROWS + 1, 'pendência', 'pendências')}: {focus.items.slice(ROWS - 1).map(item => item.title).join(', ')}</li>}
        </ul>}
      </Card>

      <Card id="habits" Icon={FiRepeat} title="Hábitos" subtitle={`Últimos ${habits.windowDays} dias · ${habits.perfectDays}/${habits.activeDays} dias perfeitos · ${habitInsights.checkIns} check-ins · hoje ${habits.todayDone}/${habits.todayTotal}`}
        action={habitInsights.atRisk.length ? <span className="dash-pill is-danger" title="Sequência em andamento ainda não feita hoje"><FiAlertTriangle aria-hidden="true" />{habitInsights.atRisk[0].title} em risco</span>
          : habitInsights.weakest ? <span className="dash-pill" title="Menor taxa nos últimos 28 dias"><FiTarget aria-hidden="true" />Reforçar: {habitInsights.weakest.title}</span> : null}>
        {!habits.habits.length ? <Empty Icon={FiRepeat} title="Nenhum hábito ainda." detail="Crie uma atividade habitual, diária ou em dias da semana." /> : <div className="dash-table" role="table" aria-label="Hábitos">
          <div className="dash-table-head" role="row"><span role="columnheader">Hábito</span><span role="columnheader">Últimos 28 dias</span><span role="columnheader">Sequência</span><span role="columnheader">Taxa</span></div>
          <div className="dash-table-body">
            {habits.habits.map(habit => <div className="dash-table-row" role="row" key={habit.id} style={{ '--habit-color': habit.color, '--row-color': habit.color }}>
              <div className="dash-row-main" role="cell"><span className="dash-row-icon"><TypeIcon icon={habit.icon} name={habit.category} /></span>
                <div className="dash-row-name"><strong title={habit.title}>{habit.title}</strong><span>{habitSchedule(habit)} · {habit.done}/{habit.expected} dias</span></div></div>
              <div className="dash-days" role="cell" aria-label={`${habit.done} de ${habit.expected} dias cumpridos`}>
                {habit.days.map(day => <i key={day.date} className={`habit-day is-${day.status}`} title={`${shortDate(day.date)}: ${statusLabel[day.status]}`} />)}
              </div>
              <span className="dash-streak" role="cell" title={`Sequência atual ${habit.streak}; recorde ${habit.best}`}><FiZap aria-hidden="true" />{habit.streak}<small><FiAward aria-hidden="true" />{habit.best}</small></span>
              <div className="dash-rate" role="cell"><b className={`score-${scoreTone(habit.rate)}`}>{shown(habit.rate)}</b><i style={{ '--share': `${habit.rate ?? 0}%` }} /></div>
            </div>)}
          </div>
        </div>}
      </Card>

      <Card id="themes" Icon={FiLayers} title="Temas" subtitle={`Concluídas por tipo nos últimos ${themes.windowDays} dias`}
        action={<span className="dash-pill" title="Feitas sobre feitas e não feitas"><b className={`score-${scoreTone(themes.rate)}`}>{shown(themes.rate)}</b>&nbsp;cumprido</span>}>
        {!themes.themes.length ? <Empty Icon={FiLayers} title="Nenhuma atividade nos últimos dias." detail="Conclua tarefas e hábitos para ver seus temas." /> : <div className="dash-themes">
          <div className="dash-donut" role="img" aria-label={`${themes.done} concluídas por tema`} style={{ background: slices.length ? `conic-gradient(${slices.join(', ')})` : 'var(--line)' }}>
            <div><strong>{themes.done}</strong><span>concluídas</span></div>
          </div>
          <ul className="dash-list dash-theme-list">
            {fit(themes.themes).map(theme => <li key={theme.id} style={{ '--row-color': theme.color }}>
              <span className="dash-row-icon"><TypeIcon icon={theme.icon} name={theme.name} /></span>
              <div className="dash-row-name"><strong title={theme.name}>{theme.name}</strong>
                <span>{theme.done} feitas · {theme.share ?? 0}% do total{theme.overdue ? <em className="is-late"> · {theme.overdue} atras.</em> : ''}</span>
                <i className="dash-bar" style={{ '--share': `${theme.rate ?? 0}%` }} /></div>
              <b className={`score-${scoreTone(theme.rate)}`}>{shown(theme.rate)}</b>
            </li>)}
            {themes.themes.length > ROWS && <li className="dash-more">E mais {plural(themes.themes.length - ROWS + 1, 'tema', 'temas')}</li>}
          </ul>
        </div>}
        {themes.attention && <p className="dash-foot is-warn"><span><FiAlertTriangle aria-hidden="true" />Pede atenção: <b>{themes.attention.name}</b>, {themes.attention.overdue ? plural(themes.attention.overdue, 'atrasada', 'atrasadas') : `${themes.attention.rate}% cumprido`}</span></p>}
      </Card>
    </div>
  </section>;
}

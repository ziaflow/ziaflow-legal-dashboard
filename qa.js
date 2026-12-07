const form = document.querySelector('#qa-form');
const question = document.querySelector('#question');
const asOf = document.querySelector('#as-of');
const ask = document.querySelector('#ask');
const state = document.querySelector('#result-status');
const evidence = document.querySelector('#result-evidence');
const citations = document.querySelector('#citations');
const operativeDate = document.querySelector('#operative-date');

const officialChapter = 'https://www.azleg.gov/legtext/57leg/1r/laws/0024.htm';
const officialDates = 'https://www.azleg.gov/general-effective-dates/';
let currentRequest;

function showState(text) {
  evidence.hidden = true;
  citations.replaceChildren();
  operativeDate.replaceChildren();
  state.textContent = text;
}

function link(url, text) {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.textContent = text;
  return anchor;
}

function render(reply) {
  if (reply.status === 'clarify') {
    showState(`Clarification needed. ${reply.message}`);
    return;
  }
  if (reply.status === 'abstain') {
    showState(`No verified answer. ${reply.message}`);
    return;
  }
  if (reply.status !== 'answered' || reply.research !== 'local_only' || !Array.isArray(reply.evidence)
      || !reply.evidence.length || reply.evidence.some(item => item.url !== officialChapter)
      || reply.date_source !== officialDates) {
    showState('Authority unavailable. The resolver did not return verified official evidence.');
    return;
  }

  showState(`As of ${reply.as_of}. ${reply.message}`);
  operativeDate.append('Chapter 24 amendment effective ', link(officialDates, reply.amendment_effective), '.');
  for (const item of reply.evidence) {
    const row = document.createElement('li');
    const quote = document.createElement('q');
    quote.textContent = item.quote;
    row.append(link(item.url, item.citation), quote);
    citations.append(row);
  }
  evidence.hidden = false;
}

function resetResult() {
  currentRequest?.abort();
  currentRequest = undefined;
  ask.disabled = false;
  showState('Submit a question to check the local archive.');
}

form.addEventListener('input', resetResult);
for (const example of form.querySelectorAll('button[data-question][data-as-of]')) {
  example.addEventListener('click', () => {
    question.value = example.dataset.question;
    asOf.value = example.dataset.asOf;
    resetResult();
    question.focus();
  });
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!question.value.trim()) {
    showState('Enter a question before submitting.');
    question.focus();
    return;
  }

  const request = new AbortController();
  currentRequest?.abort();
  currentRequest = request;
  ask.disabled = true;
  showState('Checking the local archive…');
  try {
    const response = await fetch('/api/qa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: question.value.trim(), as_of: asOf.value || null }),
      signal: request.signal,
    });
    if (!response.ok) throw new Error('Resolver unavailable');
    const reply = await response.json();
    if (currentRequest === request) render(reply);
  } catch {
    if (currentRequest === request) showState('Authority unavailable. Try again after the local resolver is ready.');
  } finally {
    if (currentRequest === request) {
      currentRequest = undefined;
      ask.disabled = false;
    }
  }
});

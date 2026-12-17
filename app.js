const sections = [...document.querySelectorAll(".page-section")];
const navLinks = [...document.querySelectorAll(".nav-link")];
const breadcrumb = document.querySelector("#breadcrumb-current");
const toast = document.querySelector("#toast");
const appLocation = document.querySelector("#app-location");
const outputLocation = document.querySelector("#output-location");
const apiToggle = document.querySelector("#api-toggle");
const apiInputWrap = document.querySelector("#api-input-wrap");
const apiLocation = document.querySelector("#api-location");
const starterSelect = document.querySelector("#starter-select");
const configJson = document.querySelector("#config-json");
const progressFill = document.querySelector("#progress-fill");
const progressLabel = document.querySelector("#progress-label");
const progressCount = document.querySelector("#progress-count");

const starterDefaults = {
  vanilla: { app: "/", output: "/" },
  react: { app: "/", output: "dist" },
  vue: { app: "/", output: "dist" },
  angular: { app: "/", output: "dist/<project-name>/browser" },
};

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timeoutId);
  showToast.timeoutId = window.setTimeout(() => toast.classList.remove("show"), 2400);
}

function updateConfig() {
  const config = {
    appLocation: appLocation.value.trim() || "/",
    apiLocation: apiToggle.checked ? (apiLocation.value.trim() || "api") : "",
    outputLocation: outputLocation.value.trim() || "/",
  };
  configJson.textContent = JSON.stringify(config, null, 2);
}

function updateProgress() {
  const quizDone = document.querySelector("#quiz-score").dataset.complete === "true";
  const deployed = document.querySelector("#pipeline-state").classList.contains("complete");
  const value = (deployed ? 50 : 0) + (quizDone ? 50 : 0);
  progressFill.style.width = `${value}%`;
  progressCount.textContent = `${value}%`;
  progressLabel.textContent = value === 100 ? "Learning path complete!" : value === 50 ? "Halfway there" : "Just getting started";
}

function setSection(sectionId) {
  const selected = sections.find((section) => section.id === sectionId) ?? sections[0];
  sections.forEach((section) => { section.hidden = section !== selected; });
  navLinks.forEach((link) => {
    const active = link.dataset.section === selected.id;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  breadcrumb.textContent = selected.id === "overview" ? "Overview" : selected.id === "playground" ? "Playground" : "Quick check";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function syncRoute() {
  const sectionId = window.location.hash.slice(1) || "overview";
  setSection(sectionId);
}

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const targetId = link.getAttribute("href").slice(1);
    if (!sections.some((section) => section.id === targetId)) return;
    event.preventDefault();
    if (window.location.hash === `#${targetId}`) setSection(targetId);
    else window.location.hash = targetId;
  });
});
window.addEventListener("hashchange", syncRoute);

starterSelect.addEventListener("change", () => {
  const defaults = starterDefaults[starterSelect.value];
  appLocation.value = defaults.app;
  outputLocation.value = defaults.output;
  updateConfig();
});
[appLocation, outputLocation, apiLocation].forEach((input) => input.addEventListener("input", updateConfig));
apiToggle.addEventListener("change", () => {
  apiInputWrap.hidden = !apiToggle.checked;
  updateConfig();
});

document.querySelector("#copy-config").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(configJson.textContent);
    showToast("Build config copied to clipboard.");
  } catch {
    showToast("Clipboard access isn’t available here. You can select and copy the config.");
  }
});

const pipelineSteps = [...document.querySelectorAll(".pipeline-step")];
const pipelineState = document.querySelector("#pipeline-state");
const deployButton = document.querySelector("#deploy-button");
const deploymentResult = document.querySelector("#deployment-result");
const explainCard = document.querySelector("#explain-card");
function wait(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

async function runDeployment() {
  const starterName = starterSelect.options[starterSelect.selectedIndex].text;
  const stepExplanations = [
    ["Repository connected", "Azure links to your chosen Git provider and watches for updates to the configured branch."],
    ["App build completed", `The ${starterName} starter is built. Azure uses the output location to find the publishable files.`],
    ["Files published", "The generated static assets are now available through Azure Static Web Apps hosting."],
    ["Site URL assigned", "Azure gives each app a URL. You can later add a custom domain and configure authentication."],
  ];

  deployButton.disabled = true;
  deployButton.innerHTML = '<span aria-hidden="true">◌</span> Running simulation…';
  deploymentResult.hidden = true;
  pipelineSteps.forEach((step) => step.classList.remove("active", "done"));
  pipelineState.textContent = "RUNNING";
  pipelineState.className = "pipeline-state running";

  for (const [index, step] of pipelineSteps.entries()) {
    step.classList.add("active");
    explainCard.querySelector("strong").textContent = stepExplanations[index][0];
    explainCard.querySelector("p").textContent = stepExplanations[index][1];
    await wait(720);
    step.classList.remove("active");
    step.classList.add("done");
  }

  document.querySelector("#url-suffix").textContent = Math.floor(1000 + Math.random() * 9000);
  deploymentResult.hidden = false;
  pipelineState.textContent = "COMPLETE";
  pipelineState.className = "pipeline-state complete";
  deployButton.disabled = false;
  deployButton.innerHTML = '<span aria-hidden="true">↻</span> Run simulation again';
  updateProgress();
}

deployButton.addEventListener("click", runDeployment);

const questions = [
  {
    question: "What does the output location tell Azure Static Web Apps?",
    options: [
      "Where to find the files it should publish",
      "Which region should host your app",
      "Where to store your Git credentials",
    ],
    answer: 0,
    explanation: "That’s it! The output location points to the built files Azure should publish. It is often called the artifact location in a workflow.",
  },
  {
    question: "What can trigger an automatic deployment after you connect a repository?",
    options: [
      "Opening your website in a new browser",
      "Pushing a commit to the configured branch",
      "Changing your computer’s wallpaper",
    ],
    answer: 1,
    explanation: "A push to the configured repository branch can trigger the build and deployment workflow automatically.",
  },
  {
    question: "Does a static website need a server process running all the time to serve its files?",
    options: [
      "Yes, every static site needs a VM",
      "Only if it uses CSS",
      "No, static files can be served by managed hosting",
    ],
    answer: 2,
    explanation: "Right. Static files can be served from managed hosting without you maintaining a web server process. You can still add APIs for dynamic functionality.",
  },
];

let questionIndex = 0;
let correctAnswers = 0;
let hasAnswered = false;
const quizQuestion = document.querySelector("#quiz-question");
const quizOptions = document.querySelector("#quiz-options");
const quizFeedback = document.querySelector("#quiz-feedback");
const quizNext = document.querySelector("#quiz-next");
const quizCounter = document.querySelector("#quiz-counter");
const quizScore = document.querySelector("#quiz-score");
const quizProgressFill = document.querySelector("#quiz-progress-fill");

function renderQuestion() {
  const question = questions[questionIndex];
  hasAnswered = false;
  quizCounter.textContent = `QUESTION ${String(questionIndex + 1).padStart(2, "0")} / ${String(questions.length).padStart(2, "0")}`;
  quizScore.textContent = `${correctAnswers} correct`;
  quizProgressFill.style.width = `${((questionIndex + 1) / questions.length) * 100}%`;
  quizQuestion.textContent = question.question;
  quizFeedback.hidden = true;
  quizFeedback.className = "quiz-feedback";
  quizNext.disabled = true;
  quizNext.textContent = "Choose an answer";
  quizOptions.replaceChildren();

  question.options.forEach((option, index) => {
    const button = document.createElement("button");
    button.className = "quiz-option";
    button.type = "button";
    button.innerHTML = `<span class="option-letter">${String.fromCharCode(65 + index)}</span><span></span>`;
    button.lastElementChild.textContent = option;
    button.addEventListener("click", () => selectAnswer(index));
    quizOptions.append(button);
  });
}

function selectAnswer(selectedIndex) {
  if (hasAnswered) return;
  hasAnswered = true;
  const question = questions[questionIndex];
  const isCorrect = selectedIndex === question.answer;
  if (isCorrect) correctAnswers += 1;
  [...quizOptions.children].forEach((button, index) => {
    button.disabled = true;
    if (index === question.answer) button.classList.add("correct");
    else if (index === selectedIndex) button.classList.add("incorrect");
  });
  quizScore.textContent = `${correctAnswers} correct`;
  quizFeedback.textContent = question.explanation;
  quizFeedback.classList.add(isCorrect ? "good" : "try-again");
  quizFeedback.hidden = false;
  quizNext.disabled = false;
  quizNext.textContent = questionIndex === questions.length - 1 ? "See my results" : "Next question";
}

function showQuizResult() {
  const percentage = Math.round((correctAnswers / questions.length) * 100);
  quizScore.dataset.complete = "true";
  quizCounter.textContent = "LEARNING CHECK COMPLETE";
  quizProgressFill.style.width = "100%";
  quizQuestion.hidden = true;
  quizOptions.hidden = true;
  quizFeedback.hidden = true;
  quizNext.hidden = true;
  const result = document.createElement("div");
  result.className = "quiz-complete";
  const heading = document.createElement("h2");
  heading.textContent = percentage === 100 ? "Nailed it!" : "Nice work!";
  const message = document.createElement("p");
  message.textContent = `You got ${correctAnswers} out of ${questions.length} correct (${percentage}%). Keep exploring and you’ll be ready to publish a site of your own.`;
  const restart = document.createElement("button");
  restart.type = "button";
  restart.className = "button button-primary";
  restart.textContent = "Try the quiz again";
  restart.addEventListener("click", restartQuiz);
  const icon = document.createElement("span");
  icon.className = "complete-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = "✓";
  result.append(icon, heading, message, restart);
  document.querySelector(".quiz-card").append(result);
  updateProgress();
}

function restartQuiz() {
  document.querySelector(".quiz-complete")?.remove();
  quizQuestion.hidden = false;
  quizOptions.hidden = false;
  quizNext.hidden = false;
  questionIndex = 0;
  correctAnswers = 0;
  quizScore.dataset.complete = "false";
  renderQuestion();
  updateProgress();
}

quizNext.addEventListener("click", () => {
  if (!hasAnswered) return;
  if (questionIndex === questions.length - 1) {
    showQuizResult();
    return;
  }
  questionIndex += 1;
  renderQuestion();
});

starterSelect.value = "vanilla";
updateConfig();
renderQuestion();
syncRoute();

// main.js (substituir seu main.js por este)
// coloca tudo dentro de uma função init para poder chamar depois do firebaseReady ou direto se firebase já estiver
(function () {
  // Config
  const SENHA_PROF = "1234";

  // Estado global
  let modoProfessor = false;
  let corSelecionada = null;
  let dbAvailable = false;

  // Função que inicializa toda a lógica da UI (chamada quando DOM + Firebase prontos)
  function initUI() {
    console.log("initUI chamado. window.db =", window.db);

    // Se o firebase estiver presente, marca
    dbAvailable = !!(window.db && typeof window.db.ref === "function");
    if (dbAvailable) console.log("Firebase disponível (db).");
    else console.log("Firebase não disponível - usando apenas localStorage.");

    // Seletores
    const celulas = Array.from(document.querySelectorAll(".editavel"));
    const botoesPainel = Array.from(document.querySelectorAll(".painel-botoes button"));
    const mensagem = document.getElementById("mensagem");

    // Prompt de senha (modo professor)
    const senha = prompt("Digite a senha para editar (ou Cancelar para modo aluno):");
    if (senha === SENHA_PROF) {
      modoProfessor = true;
      if (mensagem) mensagem.innerText = "Modo Edição (PROFESSOR)";
      botoesPainel.forEach(b => b.disabled = false);
    } else {
      modoProfessor = false;
      if (mensagem) mensagem.innerText = "Modo Visualização (ALUNO)";
      botoesPainel.forEach(b => b.disabled = true);
    }

    // Carregar textos e cores do localStorage (fallback)
    celulas.forEach(cell => {
      const id = cell.dataset.id;
      if (!id) return; // pula se não tem data-id
      const textoSalvo = localStorage.getItem(id + "_texto");
      if (textoSalvo !== null) cell.textContent = textoSalvo;
      const corFundo = localStorage.getItem(id + "_bg");
      const corTexto = localStorage.getItem(id + "_txt");
      if (corFundo !== null) cell.style.backgroundColor = corFundo;
      if (corTexto !== null) cell.style.color = corTexto;
    });

    // Se quiser sincronizar via Firebase: tenta ler valores se db disponível (opcional)
    if (dbAvailable) {
      try {
        // Ex: ler nó /cores/ (você pode adaptar a estrutura no Firebase)
        window.db.ref("cores").once("value").then(snapshot => {
          const obj = snapshot.val();
          if (obj) {
            // aplicamos só se houver chaves coincidentes com data-id
            celulas.forEach(cell => {
              const id = cell.dataset.id;
              if (id && obj[id]) {
                const { bg, txt, texto } = obj[id];
                if (bg !== undefined) cell.style.backgroundColor = bg;
                if (txt !== undefined) cell.style.color = txt;
                if (texto !== undefined) cell.textContent = texto;
              }
            });
            console.log("Sincronizado (uma vez) do Firebase.");
          }
        }).catch(err => {
          console.warn("Erro lendo cores do Firebase:", err);
        });
      } catch (e) {
        console.warn("Erro ao tentar usar window.db:", e);
      }
    }

    // SELECIONAR COR - click nos botões
    botoesPainel.forEach(btn => {
      btn.addEventListener("click", () => {
        if (!modoProfessor) {
          console.log("Bloqueado: não é professor");
          return;
        }
        corSelecionada = btn.getAttribute("data-cor");
        console.log("Cor selecionada:", corSelecionada);
      });
    });

    // PINTAR CELULAS - click
    celulas.forEach(cell => {
      // permite clicar apenas se professor (mas ainda adicionamos handler para debugging)
      cell.addEventListener("click", () => {
        if (!modoProfessor) {
          console.log("Clique bloqueado - modo aluno");
          return;
        }
        if (!corSelecionada) {
          console.log("Nenhuma cor selecionada antes de clicar na célula.");
          return;
        }

        const id = cell.dataset.id;
        let bg = "";
        let txt = "";

        if (corSelecionada === "vermelho") { bg = "#ff6b6b"; txt = "white"; }
        else if (corSelecionada === "amarelo") { bg = "#ffe66d"; txt = "black"; }
        else if (corSelecionada === "nenhum") { bg = ""; txt = ""; }

        // aplica visual
        cell.style.backgroundColor = bg;
        cell.style.color = txt;

        // salva localmente
        if (id) {
          if (corSelecionada === "nenhum") {
            localStorage.removeItem(id + "_bg");
            localStorage.removeItem(id + "_txt");
          } else {
            localStorage.setItem(id + "_bg", bg);
            localStorage.setItem(id + "_txt", txt);
          }
        }

        // opcional: salva no Firebase se disponível
        if (dbAvailable && id) {
          const payload = { bg, txt };
          window.db.ref("cores/" + id).update(payload).then(() => {
            console.log("Salvo no Firebase:", id, payload);
          }).catch(err => {
            console.warn("Erro salvando cor no Firebase:", err);
          });
        }
      });

      // EDICAO - double click para editar texto
      cell.addEventListener("dblclick", () => {
        if (!modoProfessor) return;
        const id = cell.dataset.id;
        const original = cell.textContent || "";
        const input = document.createElement("input");
        input.type = "text";
        input.value = original;
        input.style.width = "100%";
        cell.textContent = "";
        cell.appendChild(input);
        input.focus();

        function saveAndClose() {
          const novoTexto = input.value;
          cell.textContent = novoTexto;
          if (id) localStorage.setItem(id + "_texto", novoTexto);
          // opcional: salvar no Firebase
          if (dbAvailable && id) {
            window.db.ref("cores/" + id).update({ texto: novoTexto }).catch(e => console.warn(e));
          }
        }

        input.addEventListener("blur", saveAndClose);
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") input.blur(); });
      });
    });

    // Bloquear cliques para aluno (pointerEvents) — aplica apenas se não for professor
    if (!modoProfessor) {
      celulas.forEach(c => { c.style.pointerEvents = "none"; });
      console.log("Modo aluno: células bloqueadas.");
    } else {
      // garante que se for professor possam clicar
      celulas.forEach(c => { c.style.pointerEvents = "auto"; });
    }

    // fallback para o botão Selecionar Matéria (caso o HTML use outro id)
    const btnSel = document.getElementById("btnSelecionarMateria") || document.querySelector('button[onclick="abrirPainelMateria()"]') || null;
    if (btnSel) {
      btnSel.addEventListener("click", (e) => {
        e.preventDefault();
        if (typeof abrirPainelMateria === "function") {
          try { abrirPainelMateria(); return; } catch(err) { console.warn(err); }
        }
        const painel = document.getElementById("painelMateria");
        if (painel) painel.style.display = painel.style.display === "block" ? "none" : "block";
      });
    } else {
      console.warn("btnSelecionarMateria não encontrado - verifique seu HTML.");
    }

    // Debug console
    console.log("UI inicializada. botoes:", botoesPainel.length, "celulas:", celulas.length);
  } // fim initUI

  // Espera pelo DOM pronto
  document.addEventListener("DOMContentLoaded", () => {
    // Se firebase já disponível, chama direto
    if (window.db && typeof window.db.ref === "function") {
      initUI();
    } else {
      // caso contrário espera evento firebaseReady, mas também setamos timeout para inicializar sem firebase (fallback)
      let called = false;
      function tryInit() {
        if (called) return;
        called = true;
        initUI();
      }

      // tenta esperar firebaseReady por 2 segundos; se não vier, inicializa sem Firebase
      window.addEventListener('firebaseReady', () => {
        console.log("evento firebaseReady recebido.");
        tryInit();
      });

      // fallback: se após 2000ms nenhuma firebaseReady, inicializa sem firebase
      setTimeout(() => {
        if (!called) {
          console.warn("firebaseReady não chegou em 2s — inicializando UI sem Firebase.");
          tryInit();
        }
      }, 2000);
    }
  });

})(); // IIFE
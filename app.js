/**
 * R/I比 計算ツール — アプリケーションロジック
 * 
 * R/I比（Recruitment-to-Inflation ratio）を計算し、
 * 肺リクルータビリティの臨床的評価を表示する。
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM要素の取得 ---
  const inputs = {
    peepHigh: document.getElementById('peepHigh'),
    peepLow: document.getElementById('peepLow'),
    vtePlus: document.getElementById('vtePlus'),
    crsLow: document.getElementById('crsLow'),
  };

  const btnCalculate = document.getElementById('btnCalculate');
  const btnReset = document.getElementById('btnReset');
  const resultSection = document.getElementById('resultSection');
  const resultMain = document.getElementById('resultMain');
  const resultRatio = document.getElementById('resultRatio');
  const gaugeFill = document.getElementById('gaugeFill');
  const gaugeMarker = document.getElementById('gaugeMarker');
  const resultInterpretation = document.getElementById('resultInterpretation');
  const interpretationIcon = document.getElementById('interpretationIcon');
  const interpretationTitle = document.getElementById('interpretationTitle');
  const interpretationDesc = document.getElementById('interpretationDesc');
  const btnToggleDetails = document.getElementById('btnToggleDetails');
  const detailsContent = document.getElementById('detailsContent');

  // 詳細表示の各セル
  const detailDeltaPeep = document.getElementById('detailDeltaPeep');
  const detailVInflated = document.getElementById('detailVInflated');
  const detailVRecruited = document.getElementById('detailVRecruited');
  const detailRIRatio = document.getElementById('detailRIRatio');

  // --- バリデーション & ボタン制御 ---
  /** すべての入力欄に有効な値が入っているかチェック */
  function validateInputs() {
    const allFilled = Object.values(inputs).every(input => {
      const val = input.value.trim();
      return val !== '' && !isNaN(parseFloat(val));
    });
    btnCalculate.disabled = !allFilled;
    return allFilled;
  }

  /** 入力値を数値として取得 */
  function getValues() {
    return {
      peepHigh: parseFloat(inputs.peepHigh.value),
      peepLow: parseFloat(inputs.peepLow.value),
      vtePlus: parseFloat(inputs.vtePlus.value),
      crsLow: parseFloat(inputs.crsLow.value),
    };
  }

  /** 個別入力のバリデーションエラーチェック */
  function validateField(input, condition, message) {
    const card = input.closest('.input-card');
    const existing = card.querySelector('.error-message');
    if (existing) existing.remove();
    
    if (!condition) {
      card.classList.add('error');
      const errorEl = document.createElement('p');
      errorEl.className = 'error-message';
      errorEl.textContent = message;
      card.appendChild(errorEl);
      return false;
    }
    card.classList.remove('error');
    return true;
  }

  /** すべてのエラー表示をクリア */
  function clearErrors() {
    document.querySelectorAll('.input-card.error').forEach(card => {
      card.classList.remove('error');
      const err = card.querySelector('.error-message');
      if (err) err.remove();
    });
  }

  // --- 入力イベント ---
  Object.values(inputs).forEach(input => {
    input.addEventListener('input', () => {
      validateInputs();
      // 入力時にエラー表示をクリア
      const card = input.closest('.input-card');
      card.classList.remove('error');
      const err = card.querySelector('.error-message');
      if (err) err.remove();
    });

    // Enterキーで計算実行
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !btnCalculate.disabled) {
        calculate();
      }
    });
  });

  // --- 計算ロジック ---
  function calculate() {
    clearErrors();
    const vals = getValues();
    let isValid = true;

    // バリデーション
    isValid = validateField(
      inputs.peepHigh,
      vals.peepHigh > 0,
      'PEEP highは0より大きい値を入力してください'
    ) && isValid;

    isValid = validateField(
      inputs.peepLow,
      vals.peepLow >= 0,
      'PEEP lowは0以上の値を入力してください'
    ) && isValid;

    isValid = validateField(
      inputs.peepHigh,
      vals.peepHigh > vals.peepLow,
      'PEEP highはPEEP lowより大きい値にしてください'
    ) && isValid;

    isValid = validateField(
      inputs.vtePlus,
      vals.vtePlus > 0,
      '呼気換気量は0より大きい値を入力してください'
    ) && isValid;

    isValid = validateField(
      inputs.crsLow,
      vals.crsLow > 0,
      'コンプライアンスは0より大きい値を入力してください'
    ) && isValid;

    if (!isValid) return;

    // ステップ1: ΔPEEP
    const deltaPeep = vals.peepHigh - vals.peepLow;

    // ステップ2: V_inflated（予測膨張量）
    const vInflated = vals.crsLow * deltaPeep;

    // ステップ3: V_recruited（リクルート量）
    const vRecruited = vals.vtePlus - vInflated;

    // ステップ4: R/I比
    const riRatio = vRecruited / vInflated;

    // 結果表示
    displayResult(riRatio, deltaPeep, vInflated, vRecruited);
  }

  // --- 結果表示 ---
  function displayResult(riRatio, deltaPeep, vInflated, vRecruited) {
    // 結果セクションを表示
    resultSection.classList.remove('hidden');

    // R/I比の表示（小数第2位まで）
    const ratioFormatted = riRatio.toFixed(2);
    resultRatio.textContent = ratioFormatted;
    resultRatio.classList.add('animate-result');
    setTimeout(() => resultRatio.classList.remove('animate-result'), 500);

    // HIGH or LOW の分類
    const isHigh = riRatio >= 0.5;
    resultMain.className = `result-main ${isHigh ? 'high-ri' : 'low-ri'}`;
    resultInterpretation.className = `result-interpretation ${isHigh ? 'high-ri' : 'low-ri'}`;

    // ゲージ更新（0〜1.0+ の範囲で表示、最大100%）
    const gaugePercent = Math.min(Math.max(riRatio / 1.0, 0), 1) * 100;
    requestAnimationFrame(() => {
      gaugeFill.style.width = `${gaugePercent}%`;
      gaugeMarker.style.left = `${gaugePercent}%`;
    });

    // 判定メッセージ
    if (isHigh) {
      interpretationIcon.textContent = '✅';
      interpretationTitle.textContent = 'リクルータビリティ：高い';
      interpretationDesc.textContent = 
        'R/I比 ≥ 0.5 — 虚脱した肺胞が開通する余地が大きいことを示唆します。高PEEP設定が肺胞保護に有利に働く可能性があります。';
    } else {
      interpretationIcon.textContent = '⚠️';
      interpretationTitle.textContent = 'リクルータビリティ：低い';
      interpretationDesc.textContent = 
        'R/I比 < 0.5 — 高PEEPが過膨張を招くリスクが高い可能性があります。低めのPEEP設定が推奨されます。';
    }

    // 詳細計算ステップの値を更新
    detailDeltaPeep.textContent = `${deltaPeep.toFixed(1)} cmH₂O`;
    detailVInflated.textContent = `${vInflated.toFixed(1)} mL`;
    detailVRecruited.textContent = `${vRecruited.toFixed(1)} mL`;
    detailRIRatio.textContent = ratioFormatted;

    // 結果セクションまでスムーズスクロール
    setTimeout(() => {
      resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  }

  // --- 詳細表示トグル ---
  btnToggleDetails.addEventListener('click', () => {
    const isExpanded = btnToggleDetails.getAttribute('aria-expanded') === 'true';
    btnToggleDetails.setAttribute('aria-expanded', !isExpanded);
    detailsContent.classList.toggle('hidden');
    
    // ボタンテキストの切り替え
    const textNode = btnToggleDetails.childNodes[btnToggleDetails.childNodes.length - 1];
    if (isExpanded) {
      textNode.textContent = '計算過程の詳細を表示';
    } else {
      textNode.textContent = '計算過程の詳細を非表示';
    }
  });

  // --- 計算ボタン ---
  btnCalculate.addEventListener('click', calculate);

  // --- リセットボタン ---
  btnReset.addEventListener('click', () => {
    // 入力をクリア
    Object.values(inputs).forEach(input => {
      input.value = '';
    });

    // エラー表示をクリア
    clearErrors();

    // 結果を非表示に
    resultSection.classList.add('hidden');

    // ゲージをリセット
    gaugeFill.style.width = '0';
    gaugeMarker.style.left = '0';

    // 詳細を閉じる
    btnToggleDetails.setAttribute('aria-expanded', 'false');
    detailsContent.classList.add('hidden');
    const textNode = btnToggleDetails.childNodes[btnToggleDetails.childNodes.length - 1];
    textNode.textContent = '計算過程の詳細を表示';

    // ボタンを無効化
    btnCalculate.disabled = true;

    // 最初の入力にフォーカス
    inputs.peepHigh.focus();
  });

  // 初期ロードでバリデーション
  validateInputs();
});

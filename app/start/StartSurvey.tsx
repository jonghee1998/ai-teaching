'use client';

import Link from 'next/link';
import { useState, type MouseEvent } from 'react';
import type { AiId, Level, RealAiId } from '../../lib/curriculum';
import { SAVE_WAIT_MS, saveSurveyProfile, waitThenGo } from '../../lib/learner-sync';
import { AI_OPTIONS, LEVEL_OPTIONS, UNSURE_LEVEL } from '../../lib/lesson-view';
import type { Providers } from '../../lib/providers';
import { aiHasUnverifiedPlan, planDisplayLabel, plansFor, surveyHref, surveyProfile, toggleAi } from '../../lib/survey';
import { UI_TEXT } from '../../lib/ui-text';

// 첫 설문: ① 내 수준 ② 쓰는 AI(여러 개, 안 써봄은 단독) ③ 고른 AI마다 요금제.
// 완료 주소는 surveyHref(→ formatAiQuery)로 만들어요(공유 링크용 쿼리 그대로).
// 완료를 누르면 saveSurveyProfile이 저장하고(로그인 상태면 계정 — 세션 티켓을 붙여서, 아니면 이 브라우저)
// SAVE_WAIT_MS까지만 기다린 뒤 첫 레슨(1-1)으로 가요. 로그인 여부는 /api/me/profile 응답으로만 알아요.

type LevelChoice = Level | 'unsure';
const UNSURE = 'unsure' as const;

export function StartSurvey({ providers }: { providers: Providers }) {
  const t = UI_TEXT.survey;
  const [levelChoice, setLevelChoice] = useState<LevelChoice | null>(null);
  const [ais, setAis] = useState<AiId[]>([]);
  const [plans, setPlans] = useState<Partial<Record<RealAiId, string>>>({});
  const [saving, setSaving] = useState(false);

  const level: Level | null = levelChoice === UNSURE ? UNSURE_LEVEL.value : levelChoice;
  const profile = surveyProfile(ais, plans, providers);
  const href = level && profile ? surveyHref(level, profile) : null;
  const realAis = ais.filter((a): a is RealAiId => a !== 'none');

  function finish(e: MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    if (saving || !level || !profile || !href) return;
    setSaving(true);
    const saving$ = saveSurveyProfile({ level, ais: profile.ais, updatedAt: new Date().toISOString() });
    void waitThenGo(saving$, () => window.location.assign(href), SAVE_WAIT_MS);
  }

  const levelChoices: { key: LevelChoice; label: string; who: string }[] = [
    ...LEVEL_OPTIONS.map((o) => ({ key: o.value as LevelChoice, label: o.label, who: o.who })),
    { key: UNSURE, label: UNSURE_LEVEL.label, who: UNSURE_LEVEL.who },
  ];

  return (
    <form className="survey" onSubmit={(e) => e.preventDefault()}>
      <fieldset className="block">
        <legend>
          <span className="step">1</span>
          {t.levelTitle}
        </legend>
        <p className="hint">{t.levelHint}</p>
        <div className="choices">
          {levelChoices.map((c) => (
            <label key={c.key} className={`choice${c.key === UNSURE ? ' unsure' : ''}`}>
              <input
                type="radio"
                name="level"
                value={c.key}
                checked={levelChoice === c.key}
                onChange={() => setLevelChoice(c.key)}
              />
              <span className="mark" aria-hidden="true" />
              <span className="txt">
                <b>{c.label}</b>
                <small>{c.who}</small>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="block">
        <legend>
          <span className="step">2</span>
          {t.aiTitle}
        </legend>
        <p className="hint">{t.aiHint}</p>
        <div className="seg">
          {AI_OPTIONS.map((o) => (
            <label key={o.value}>
              <input
                type="checkbox"
                name="ai"
                value={o.value}
                checked={ais.includes(o.value)}
                onChange={() => setAis((cur) => toggleAi(cur, o.value))}
              />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="block">
        <legend>
          <span className="step">3</span>
          {t.planTitle}
        </legend>
        {realAis.length > 0 ? (
          <>
            <p className="hint">{t.planHint}</p>
            {realAis.map((ai) => {
              const label = AI_OPTIONS.find((o) => o.value === ai)?.label ?? ai;
              return (
                <div key={ai} className="ai" role="radiogroup" aria-label={`${label} ${t.planTitle}`}>
                  <b>{label}</b>
                  <div className="seg">
                    {plansFor(providers, ai).map((pl) => (
                      <label key={pl.id}>
                        <input
                          type="radio"
                          name={`plan-${ai}`}
                          value={pl.id}
                          checked={plans[ai] === pl.id}
                          onChange={() => setPlans((cur) => ({ ...cur, [ai]: pl.id }))}
                        />
                        <span>{planDisplayLabel(pl.label).text}</span>
                      </label>
                    ))}
                  </div>
                  {aiHasUnverifiedPlan(providers, ai) ? (
                    <p className="hint plan-pending" data-plan-pending={ai}>
                      {t.planPendingNote}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </>
        ) : (
          <p className="hint">{ais.includes('none') ? t.planNone : t.planEmpty}</p>
        )}
      </fieldset>

      <div className="end">
        {href ? (
          <Link className="btn" href={href} onClick={finish} aria-busy={saving || undefined}>
            {saving ? t.saving : t.done}
          </Link>
        ) : (
          <button className="btn" type="button" disabled aria-describedby="survey-need">
            {t.done}
          </button>
        )}
        <p id="survey-need" className="end-note">
          {href ? t.saveLater : t.needMore}
        </p>
      </div>
    </form>
  );
}

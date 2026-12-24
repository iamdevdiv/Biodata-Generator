import { FORM_STEPS } from '../data/formFields'

// FA icon for each step
const STEP_ICONS = {
  1: 'fa-solid fa-om',
  2: 'fa-solid fa-user',
  3: 'fa-solid fa-users',
  4: 'fa-solid fa-phone',
  5: 'fa-solid fa-palette',
}

export default function StepIndicator({ currentStep, onStepClick, hasName = false }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: '100%',
      maxWidth: '600px',
      margin: '0 auto',
      padding: '0 1rem',
    }}>
      {FORM_STEPS.map((step, index) => {
        const isDone = step.id < currentStep
        const isActive = step.id === currentStep
        const isLast = index === FORM_STEPS.length - 1
        const isUnlocked = step.id <= 2 || hasName

        return (
          <div key={step.id} style={{ display: 'flex', alignItems: 'center', flex: isLast ? '0 0 auto' : '1' }}>
            {/* Circle + label */}
            <div
              onClick={() => onStepClick && onStepClick(step.id)}
              title={!isUnlocked ? 'Please enter your Full Name in Step 2 to unlock' : step.label}
              style={{
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', gap: '0.375rem',
                cursor: isUnlocked ? 'pointer' : 'not-allowed',
                opacity: isUnlocked ? 1 : 0.55,
                flexShrink: 0,
                transition: 'all 0.25s ease',
              }}
            >
              <div style={{
                width: '42px', height: '42px', borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.3s ease',
                border: '2px solid',
                borderColor: isDone ? '#C8A951' : isActive ? '#C92444' : 'rgba(255,255,255,0.1)',
                background: isDone
                  ? '#C8A951'
                  : isActive
                    ? 'linear-gradient(135deg, #9B1B30, #C92444)'
                    : 'rgba(255,255,255,0.03)',
                boxShadow: isActive ? '0 0 18px rgba(201,36,68,0.4)' : isDone ? '0 0 10px rgba(200,169,81,0.2)' : 'none',
              }}>
                {isDone ? (
                  <i className="fa-solid fa-check" style={{ fontSize: '0.9rem', color: '#0A0615' }} />
                ) : (
                  <i className={STEP_ICONS[step.id]} style={{
                    fontSize: '1rem',
                    color: isActive ? '#fff' : isUnlocked ? '#9CA3AF' : '#4B5563',
                  }} />
                )}
              </div>
              <span style={{
                fontSize: '0.6563rem',
                fontWeight: isActive ? 600 : 400,
                color: isActive ? '#F1EFE7' : isDone ? '#C8A951' : isUnlocked ? '#9CA3AF' : '#4B5563',
                textAlign: 'center',
                whiteSpace: 'nowrap',
                fontFamily: 'var(--font-family-sans)',
                letterSpacing: '0.02em',
              }}>
                {step.label}
              </span>
            </div>

            {/* Connector */}
            {!isLast && (
              <div style={{
                flex: 1,
                height: '2px',
                margin: '-1.25rem 0.5rem 0',
                background: isDone
                  ? 'linear-gradient(90deg, #C8A951, rgba(200,169,81,0.4))'
                  : 'rgba(255,255,255,0.07)',
                borderRadius: '2px',
                transition: 'background 0.4s ease',
              }} />
            )}
          </div>
        )
      })}
    </div>
  )
}

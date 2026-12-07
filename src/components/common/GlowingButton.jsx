import './GlowingButton.css'

export function GlowingButton({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  icon = null,
  iconPosition = 'trailing',
  href = null,
  className = '',
  type = 'button',
  ...rest
}) {
  const classes = [
    'dn-btn',
    `dn-btn--${variant}`,
    `dn-btn--${size}`,
    fullWidth ? 'dn-btn--full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const content = (
    <>
      {icon && iconPosition === 'leading' && (
        <span className="dn-btn__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{children}</span>
      {icon && iconPosition === 'trailing' && (
        <span className="dn-btn__icon dn-btn__icon--trailing" aria-hidden="true">
          {icon}
        </span>
      )}
    </>
  )

  if (href) {
    return (
      <a href={href} className={classes} {...rest}>
        {content}
      </a>
    )
  }

  return (
    <button type={type} className={classes} {...rest}>
      {content}
    </button>
  )
}

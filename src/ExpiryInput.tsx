const monthPattern = '(0[1-9]|1[0-2])-[0-9]{2}'
const validMonth = new RegExp(`^${monthPattern}$`)

export function parseExpiryMonth(value: string) {
  if (!validMonth.test(value)) return ''
  const [month, year] = value.split('-')
  return `20${year}-${month}`
}

export function ExpiryInput({
  value,
  onChange,
  'aria-label': label
}: {
  value: string
  onChange: (value: string) => void
  'aria-label'?: string
}) {
  return (
    <input
      type="text"
      inputMode="numeric"
      aria-label={label}
      placeholder="ММ-ГГ"
      pattern={monthPattern}
      title="Месяц и год, например 11-27"
      value={value}
      onChange={(event) => {
        const input = event.target.value
        if (!/^(?:\d{0,4}|\d{0,2}-\d{0,2})$/.test(input)) return
        onChange(input.replace(/^(\d{2})(\d)/, '$1-$2'))
      }}
    />
  )
}

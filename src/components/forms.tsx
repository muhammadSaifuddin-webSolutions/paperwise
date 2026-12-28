export function form(fn: (data: FormData) => void, children: React.ReactNode, label = 'Save') {
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        fn(new FormData(e.currentTarget))
      }}
    >
      {children}
      <button className="primary">{label}</button>
    </form>
  )
}

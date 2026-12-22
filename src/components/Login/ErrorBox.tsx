interface ErrorBoxProps {
  message: string;
  marginTop?: number;
}

export function ErrorBox({ message, marginTop }: ErrorBoxProps) {
  return (
    <div
      className="fi"
      style={{
        marginTop,
        background: 'rgba(239,68,68,0.08)',
        border: '1px solid rgba(239,68,68,0.2)',
        borderRadius: 8,
        padding: '10px 14px',
        color: '#FCA5A5',
        fontSize: 13,
        fontWeight: 300,
      }}
    >
      {message}
    </div>
  );
}

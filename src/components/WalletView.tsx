{/* ========== FORMULÁRIO DE ADICIONAR CARTÃO ========== */}
<section style={{ marginTop: 40, marginBottom: 40 }}>
  <h2 style={{ fontSize: 19, marginBottom: 20 }}>Adicionar Cartão de Crédito</h2>

  <form onSubmit={handleSalvarCartao}>
    <div style={{ marginBottom: 16 }}>
      <input
        type="text"
        inputMode="numeric"
        placeholder="Número do Cartão"
        value={cardNumero}
        onChange={handleCardNumero}
        maxLength={19}
        style={{ width: '100%', padding: '14px 12px', fontSize: 16, borderRadius: 6, border: '1px solid #444', background: '#1c1c1c', color: '#fff' }}
      />
    </div>

    <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
      <input
        type="text"
        inputMode="numeric"
        placeholder="Validade (MM/AA)"
        value={cardValidade}
        onChange={handleCardValidade}
        maxLength={5}
        style={{ flex: 2, padding: '14px 12px', fontSize: 16, borderRadius: 6, border: '1px solid #444', background: '#1c1c1c', color: '#fff' }}
      />
      <input
        type="text"
        inputMode="numeric"
        placeholder="CVV"
        value={cardCvv}
        onChange={handleCardCvv}
        maxLength={4}
        style={{ flex: 1, padding: '14px 12px', fontSize: 16, borderRadius: 6, border: '1px solid #444', background: '#1c1c1c', color: '#fff' }}
      />
    </div>

    <div style={{ marginBottom: 20 }}>
      <input
        type="text"
        placeholder="Nome no Cartão"
        value={cardNome}
        onChange={handleCardNome}
        style={{ width: '100%', padding: '14px 12px', fontSize: 16, borderRadius: 6, border: '1px solid #444', background: '#1c1c1c', color: '#fff' }}
      />
    </div>

    <button
      type="submit"
      disabled={!cardValido}
      style={{
        width: '100%',
        padding: 14,
        border: 'none',
        borderRadius: 6,
        background: cardValido ? '#ee4d2d' : '#ee4d2d66',
        color: 'white',
        fontSize: 16,
        fontWeight: 600,
        cursor: cardValido ? 'pointer' : 'not-allowed',
      }}
    >
      Salvar Cartão
    </button>

    {cardMsg && (
      <p style={{ marginTop: 12, textAlign: 'center', color: '#26aa6b' }}>
        {cardMsg}
      </p>
    )}
  </form>
</section>

type Props = {
  uri: string | null;
  label: string;
  onOpen?: () => void;
};

export function WebSalonCover({ uri, label, onOpen }: Props) {
  return (
    <div className="sessly-hero">
      {uri ? (
        <>
          <img className="sessly-hero-blur" src={uri} alt="" />
          <button type="button" className="sessly-hero-hit" onClick={onOpen} aria-label={`Powiększ zdjęcie: ${label}`}>
            <img className="sessly-hero-photo" src={uri} alt="" />
          </button>
        </>
      ) : (
        <div className="sessly-hero-empty" aria-hidden="true">
          <span>{(label || 'S').slice(0, 1).toUpperCase()}</span>
        </div>
      )}
    </div>
  );
}

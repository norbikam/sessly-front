type Props = {
  onCover: (file: File) => void;
  onLogo: (file: File) => void;
};

export function WebImageInputs({ onCover, onLogo }: Props) {
  return (
    <>
      <input
        data-testid="salon-cover-file"
        type="file"
        accept="image/*,.heic,.heif"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) onCover(file);
        }}
      />
      <input
        data-testid="salon-logo-file"
        type="file"
        accept="image/*,.heic,.heif"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) onLogo(file);
        }}
      />
    </>
  );
}

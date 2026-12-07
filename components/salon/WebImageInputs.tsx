type Props = {
  onCover: (file: File) => void;
  onLogo: (file: File) => void;
};

/** Native has no DOM file input. The web file renders the pickers. */
export function WebImageInputs(_props: Props) {
  return null;
}

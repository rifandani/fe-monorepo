import { useState } from "react";

export const useBaseSheet = () => {
  const [isPresented, setIsPresented] = useState(false);

  const handleOpen = () => {
    setIsPresented(true);
  };

  const handleClose = () => {
    setIsPresented(false);
  };

  return { isPresented, handleOpen, handleClose };
};

"use client";

import { useState } from "react";
import { Calculator as CalculatorIcon, Backspace } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function AdvancedCalculator() {
  const [currentOperand, setCurrentOperand] = useState("0");
  const [previousOperand, setPreviousOperand] = useState<string | null>(null);
  const [operation, setOperation] = useState<string | null>(null);
  const [overwrite, setOverwrite] = useState(true);

  const handleNumberClick = (number: string) => {
    if (overwrite) {
      setCurrentOperand(number);
      setOverwrite(false);
    } else {
      if (number === "0" && currentOperand === "0") return;
      if (number === "." && currentOperand.includes(".")) return;
      setCurrentOperand((prev) => prev + number);
    }
  };

  const chooseOperation = (op: string) => {
    if (currentOperand === "" && previousOperand === null) return;
    if (previousOperand !== null) {
      compute();
    }
    setOperation(op);
    setPreviousOperand(currentOperand);
    setOverwrite(true);
  };

  const compute = () => {
    let computation;
    const prev = parseFloat(previousOperand!);
    const current = parseFloat(currentOperand);
    if (isNaN(prev) || isNaN(current)) return;

    switch (operation) {
      case "+":
        computation = prev + current;
        break;
      case "-":
        computation = prev - current;
        break;
      case "×":
        computation = prev * current;
        break;
      case "÷":
        computation = prev / current;
        break;
      default:
        return;
    }
    setCurrentOperand(computation.toString());
    setOperation(null);
    setPreviousOperand(null);
    setOverwrite(true);
  };

  const clear = () => {
    setCurrentOperand("0");
    setPreviousOperand(null);
    setOperation(null);
    setOverwrite(true);
  };

  const deleteDigit = () => {
    if (overwrite) {
      setCurrentOperand("0");
      setOverwrite(true);
      return;
    }
    if (currentOperand.length === 1) {
      setCurrentOperand("0");
      setOverwrite(true);
    } else {
      setCurrentOperand((prev) => prev.slice(0, -1));
    }
  };

  const percentage = () => {
    if (currentOperand === "0") return;
    setCurrentOperand((prev) => (parseFloat(prev) / 100).toString());
  };

  const renderButton = (value: string | React.ReactNode, onClick: () => void, className = "") => (
    <Button
      variant="outline"
      className={`text-2xl h-16 ${className}`}
      onClick={onClick}
    >
      {value}
    </Button>
  );

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon">
          <CalculatorIcon className="h-4 w-4" />
          <span className="sr-only">Open Calculator</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xs">
        <DialogHeader>
          <DialogTitle>Advanced Calculator</DialogTitle>
          <DialogDescription>
            A handy calculator for your financial needs.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="bg-muted rounded-md p-4 text-right">
            <div className="text-muted-foreground text-xl break-words h-7">
              {previousOperand} {operation}
            </div>
            <div className="text-foreground text-4xl font-mono break-words">
              {currentOperand}
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {renderButton("AC", clear, "bg-muted")}
            {renderButton(<Backspace className="h-6 w-6" />, deleteDigit, "bg-muted")}
            {renderButton("%", percentage, "bg-muted")}
            {renderButton("÷", () => chooseOperation("÷"), "bg-primary text-primary-foreground")}

            {renderButton("7", () => handleNumberClick("7"))}
            {renderButton("8", () => handleNumberClick("8"))}
            {renderButton("9", () => handleNumberClick("9"))}
            {renderButton("×", () => chooseOperation("×"), "bg-primary text-primary-foreground")}

            {renderButton("4", () => handleNumberClick("4"))}
            {renderButton("5", () => handleNumberClick("5"))}
            {renderButton("6", () => handleNumberClick("6"))}
            {renderButton("-", () => chooseOperation("-"), "bg-primary text-primary-foreground")}

            {renderButton("1", () => handleNumberClick("1"))}
            {renderButton("2", () => handleNumberClick("2"))}
            {renderButton("3", () => handleNumberClick("3"))}
            {renderButton("+", () => chooseOperation("+"), "bg-primary text-primary-foreground")}

            {renderButton("0", () => handleNumberClick("0"), "col-span-2")}
            {renderButton(".", () => handleNumberClick("."))}
            {renderButton("=", compute, "bg-primary text-primary-foreground")}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
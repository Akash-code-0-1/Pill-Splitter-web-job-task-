import React, { useState, useRef } from "react";

type BorderRadius = {
  topLeft: number;
  topRight: number;
  bottomLeft: number;
  bottomRight: number;
};

type Pill = {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  borderRadius: BorderRadius;
};

export default function App() {
  const [pills, setPills] = useState<Pill[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [justDragged, setJustDragged] = useState(false);
  const [shakeId, setShakeId] = useState<number | null>(null); // 🔹 For shake animation
  const pillIdRef = useRef(0);

  const MIN_PILL_SIZE = 40;
  const MIN_PART_SIZE = 20;
  const DEFAULT_RADIUS = 20;

  function getRandomColor() {
    const colors = [
      "#e57373",
      "#64b5f6",
      "#81c784",
      "#fff176",
      "#ba68c8",
      "#ff8a65",
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  const copyBorderRadius = (br: BorderRadius): BorderRadius => ({ ...br });

  const splitPillVertical = (pill: Pill, splitX: number): Pill[] | null => {
    const leftWidth = splitX - pill.x;
    const rightWidth = pill.x + pill.w - splitX;

    if (leftWidth < MIN_PART_SIZE || rightWidth < MIN_PART_SIZE) {
      setShakeId(pill.id); // 🔹 Trigger shake
      setTimeout(() => setShakeId(null), 300); // remove after animation
      return null;
    }

    const leftBR = copyBorderRadius(pill.borderRadius);
    leftBR.topRight = 0;
    leftBR.bottomRight = 0;

    const rightBR = copyBorderRadius(pill.borderRadius);
    rightBR.topLeft = 0;
    rightBR.bottomLeft = 0;

    pillIdRef.current++;
    const leftPart: Pill = {
      ...pill,
      id: pillIdRef.current,
      w: leftWidth,
      borderRadius: leftBR,
    };

    pillIdRef.current++;
    const rightPart: Pill = {
      ...pill,
      id: pillIdRef.current,
      x: splitX,
      w: rightWidth,
      borderRadius: rightBR,
    };

    return [leftPart, rightPart];
  };

  const splitPillHorizontal = (pill: Pill, splitY: number): Pill[] | null => {
    const topHeight = splitY - pill.y;
    const bottomHeight = pill.y + pill.h - splitY;

    if (topHeight < MIN_PART_SIZE || bottomHeight < MIN_PART_SIZE) {
      setShakeId(pill.id); // 🔹 Trigger shake
      setTimeout(() => setShakeId(null), 300);
      return null;
    }

    const topBR = copyBorderRadius(pill.borderRadius);
    topBR.bottomLeft = 0;
    topBR.bottomRight = 0;

    const bottomBR = copyBorderRadius(pill.borderRadius);
    bottomBR.topLeft = 0;
    bottomBR.topRight = 0;

    pillIdRef.current++;
    const topPart: Pill = {
      ...pill,
      id: pillIdRef.current,
      h: topHeight,
      borderRadius: topBR,
    };

    pillIdRef.current++;
    const bottomPart: Pill = {
      ...pill,
      id: pillIdRef.current,
      y: splitY,
      h: bottomHeight,
      borderRadius: bottomBR,
    };

    return [topPart, bottomPart];
  };

  const performSplit = (x: number, y: number) => {
    let afterVerticalSplit: Pill[] = [];
    pills.forEach((p) => {
      if (x > p.x && x < p.x + p.w) {
        const splitParts = splitPillVertical(p, x);
        if (splitParts) {
          afterVerticalSplit.push(...splitParts);
        } else {
          afterVerticalSplit.push(p);
        }
      } else {
        afterVerticalSplit.push(p);
      }
    });

    let afterHorizontalSplit: Pill[] = [];
    afterVerticalSplit.forEach((p) => {
      if (y > p.y && y < p.y + p.h) {
        const splitParts = splitPillHorizontal(p, y);
        if (splitParts) {
          afterHorizontalSplit.push(...splitParts);
        } else {
          afterHorizontalSplit.push(p);
        }
      } else {
        afterHorizontalSplit.push(p);
      }
    });

    setPills(afterHorizontalSplit);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.dataset.pid) {
      const id = parseInt(target.dataset.pid);
      setDraggingId(id);
      const pill = pills.find((p) => p.id === id);
      if (pill) {
        setDragOffset({
          x: e.clientX - pill.x,
          y: e.clientY - pill.y,
        });
        setStartPos({ x: e.clientX, y: e.clientY });
      }
      return;
    }
    setDrawing(true);
    setStartPos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    setCursor({ x: e.clientX, y: e.clientY });

    if (draggingId !== null) {
      setPills((prev) =>
        prev.map((p) =>
          p.id === draggingId
            ? { ...p, x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y }
            : p
        )
      );
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    const dx = Math.abs(e.clientX - startPos.x);
    const dy = Math.abs(e.clientY - startPos.y);
    const dragged = dx > 3 || dy > 3;

    if (draggingId !== null) {
      if (dragged) {
        setJustDragged(true);
      } else {
        setCursor({ x: e.clientX, y: e.clientY });
        performSplit(e.clientX, e.clientY);
      }
    } else if (drawing && dragged) {
      const x1 = startPos.x;
      const y1 = startPos.y;
      const x2 = e.clientX;
      const y2 = e.clientY;

      const left = Math.min(x1, x2);
      const top = Math.min(y1, y2);
      const width = Math.max(MIN_PILL_SIZE, Math.abs(x2 - x1));
      const height = Math.max(MIN_PILL_SIZE, Math.abs(y2 - y1));

      pillIdRef.current++;
      setPills((prev) => [
        ...prev,
        {
          id: pillIdRef.current,
          x: left,
          y: top,
          w: width,
          h: height,
          color: getRandomColor(),
          borderRadius: {
            topLeft: DEFAULT_RADIUS,
            topRight: DEFAULT_RADIUS,
            bottomLeft: DEFAULT_RADIUS,
            bottomRight: DEFAULT_RADIUS,
          },
        },
      ]);
    } else if (!dragged && draggingId === null) {
      setCursor({ x: e.clientX, y: e.clientY });
      performSplit(e.clientX, e.clientY);
    }

    setDrawing(false);
    setDraggingId(null);
  };

  return (
    <div
      className="w-screen h-screen relative bg-gray-100 overflow-hidden select-none"
      style={{ cursor: "crosshair" }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      {/* Crosshair Lines */}
      <div
        className="absolute top-0 bottom-0 w-[1px] bg-red-500 pointer-events-none z-[1000]"
        style={{ left: cursor.x }}
      />
      <div
        className="absolute left-0 right-0 h-[1px] bg-gray-400 pointer-events-none z-[1000]"
        style={{ top: cursor.y }}
      />

      {/* Pills */}
      {pills.map((p) => {
        const maxRadiusX = p.w / 2;
        const maxRadiusY = p.h / 2;

        const borderRadiusStyle = {
          borderTopLeftRadius: Math.min(
            p.borderRadius.topLeft,
            maxRadiusX,
            maxRadiusY
          ),
          borderTopRightRadius: Math.min(
            p.borderRadius.topRight,
            maxRadiusX,
            maxRadiusY
          ),
          borderBottomLeftRadius: Math.min(
            p.borderRadius.bottomLeft,
            maxRadiusX,
            maxRadiusY
          ),
          borderBottomRightRadius: Math.min(
            p.borderRadius.bottomRight,
            maxRadiusX,
            maxRadiusY
          ),
        };

        return (
          <div
            key={p.id}
            data-pid={p.id}
            className={`border border-black absolute z-0 transition-transform duration-150 ${
              shakeId === p.id ? "translate-x-2" : ""
            }`}
            style={{
              left: p.x,
              top: p.y,
              width: p.w,
              height: p.h,
              backgroundColor: p.color,
              boxSizing: "border-box",
              cursor:
                draggingId === p.id
                  ? "grabbing"
                  : "grab",
              ...borderRadiusStyle,
            }}
          />
        );
      })}

      {/* Drawing Preview */}
      {drawing && (
        <div
          className="absolute border-2 border-dashed border-gray-400 rounded-[20px] pointer-events-none"
          style={{
            left: Math.min(startPos.x, cursor.x),
            top: Math.min(startPos.y, cursor.y),
            width: Math.max(MIN_PILL_SIZE, Math.abs(cursor.x - startPos.x)),
            height: Math.max(MIN_PILL_SIZE, Math.abs(cursor.y - startPos.y)),
          }}
        />
      )}
    </div>
  );
}

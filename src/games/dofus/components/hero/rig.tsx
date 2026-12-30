import type { ReactNode } from "react";
import type { Look } from "../../look";
import { Pivot } from "./anim";
import { Cape, F, INK, L, Lit, P, shift, type Tint } from "./parts";

/** What a class drawing gets: its colours, and whether it is the woman. */
export type Ctx = { f: boolean; skin: string; hair: string; main: string; trim: string; detail: string; legs: string; id: string };
type Part = (c: Ctx) => ReactNode;
type By<T> = T | { m: T; f: T };
export type HeroDef = {
  build?: "strong" | "slim" | "stout";
  /** Behind everything: wings, a tail, a pack. */
  back?: Part;
  hairBack?: By<keyof typeof HAIR_BACK | null>;
  hair?: By<keyof typeof HAIR_FRONT | null>;
  face?: "human" | "cat" | "dog" | "panda" | "skull";
  ears?: "round" | "pointed" | "none";
  iris: string;
  /** Glowing eyes without a pupil. */
  glow?: boolean;
  mood?: "bold" | "calm" | "sly" | "happy";
  /** Clothes over the torso (clipped to it), then what hangs from the waist, then the belt. */
  torso: Part;
  skirt?: Part;
  belt?: Part;
  /** Colour of the upper sleeves and of the gloves; none leaves the skin bare. */
  sleeve?: Part2;
  glove?: Part2;
  /** Marks and wraps on the arms (clipped to each arm). */
  arms?: Part;
  /** Over the shoulders and round the neck. */
  over?: Part;
  legs?: Part;
  boots?: Part2;
  cuff?: Part2;
  marks?: Part;
  /** The class' own headgear: leaves when a hat is worn. */
  headgear?: Part;
  /** Stays with a hat: horns, a beard, glasses. */
  headKeep?: Part;
  /** What the free hand holds or calls up: the sign of the class. */
  sign?: Part;
};
type Part2 = (c: Ctx) => string;

const BODY = {
  strong: { m: "M138 202C152 190 176 186 200 186C224 186 248 190 262 202C266 226 254 250 240 272C236 284 236 294 238 306C214 314 186 314 162 306C164 294 164 284 160 272C146 250 134 226 138 202Z" },
  slim: { m: "M148 202C160 192 180 188 200 188C220 188 240 192 252 202C254 226 246 248 238 270C234 284 235 294 237 306C214 314 186 314 163 306C165 294 166 284 162 270C154 248 146 226 148 202Z" },
  stout: { m: "M140 204C154 192 178 188 200 188C222 188 246 192 260 204C270 232 272 262 256 298C222 318 178 318 144 298C128 262 130 232 140 204Z" },
  woman: "M150 202C164 196 178 194 187 186H213C222 194 236 196 250 202C250 222 238 240 230 256C226 270 230 284 238 304C214 314 186 314 162 304C170 284 174 270 170 256C162 240 150 224 150 202Z",
};
const ARM = {
  m: ["M150 194C128 192 114 204 108 222C100 240 90 252 80 266C74 278 70 288 70 296L96 306C104 294 112 284 122 274C140 260 154 242 162 220Z", "M250 194C272 192 286 204 292 222C302 240 312 250 320 264C324 276 324 288 320 298L294 302C292 288 288 280 280 272C264 258 248 242 238 220Z"],
  f: ["M160 198C144 198 134 210 126 226C116 242 104 250 92 264C84 276 78 286 78 294L98 304C106 292 114 282 124 272C140 258 154 240 164 222Z", "M240 198C256 198 266 208 274 224C284 240 294 248 302 262C306 274 306 284 304 294L282 298C280 286 276 278 268 270C254 258 242 242 236 222Z"],
};
const FACE = {
  m: "M164 118C162 142 166 160 180 174C190 184 206 184 216 174C230 160 234 142 232 118C230 96 214 86 198 86C182 86 166 96 164 118Z",
  f: "M166 120C164 146 172 164 186 175C194 181 202 181 210 175C224 164 232 146 230 120C228 98 214 88 198 88C182 88 168 98 166 120Z",
  beast: "M160 120C156 142 164 158 178 168C188 180 208 180 218 168C232 158 240 142 236 120C232 96 216 84 198 84C180 84 164 96 160 120Z",
  skull: "M162 116C160 138 166 150 176 156L178 176C190 184 206 184 218 176L220 156C230 150 236 138 234 116C232 92 216 82 198 82C180 82 164 92 162 116Z",
};
const LEGS = {
  m: "M160 302C146 330 140 358 138 384C134 402 132 416 132 428L168 432C174 404 184 368 197 330L203 330C216 364 228 400 236 432L272 426C268 408 266 394 262 378C258 352 250 326 240 302Z",
  f: "M164 300C156 326 150 356 146 384C144 402 142 416 142 428L172 430C176 402 184 366 196 326L204 326C216 362 226 398 232 430L262 426C260 408 258 392 254 376C250 348 244 324 236 300Z",
};

export const HAIR_BACK = {
  mane: "M166 96C142 104 130 126 134 146L112 138C114 160 126 174 142 180L122 186C138 202 160 206 180 200H222C242 204 262 200 276 184L258 180C274 170 284 154 284 134L264 144C266 122 252 102 232 94Z",
  tail: "M214 88C250 66 296 78 316 116C330 146 322 178 346 204C322 206 306 196 298 182C300 204 312 220 328 232C298 234 276 214 270 184C264 158 254 134 226 122Z",
  long: "M164 96C130 130 138 196 112 250C134 258 152 250 164 236C176 254 188 258 200 258C212 258 224 254 236 236C248 250 266 258 288 250C262 196 270 130 234 96Z",
  braids: "M168 104C140 128 142 160 128 178C122 190 136 196 130 208C122 220 134 226 126 240L140 262L150 238C160 228 146 218 156 206C164 194 152 186 160 172ZM230 104C258 128 256 160 270 178C276 190 262 196 268 208C276 220 264 226 272 240L258 262L248 238C238 228 252 218 242 206C234 194 246 186 238 172Z",
  twin: "M172 96C140 78 104 92 96 128C90 156 104 176 88 204C112 202 130 188 134 164C138 142 150 128 170 126ZM226 96C258 78 294 92 302 128C308 156 294 176 310 204C286 202 268 188 264 164C260 142 248 128 228 126Z",
  puff: "M150 90C128 88 118 108 126 124C112 134 116 158 132 162C134 180 154 186 168 178H230C244 186 264 180 266 162C282 158 286 134 272 124C280 108 270 88 248 90C240 68 158 68 150 90Z",
};
export const HAIR_FRONT = {
  spiky: "M156 138C148 118 150 96 164 82L150 78C164 66 180 64 190 68L192 52C204 56 212 62 216 70L238 62C236 74 236 80 234 84C250 98 252 118 242 138C240 126 236 116 228 108L220 118L212 104L198 120L190 104L178 118L172 108C164 116 158 126 156 138Z",
  swept: "M158 142C148 104 160 72 196 68C230 64 252 92 240 142C238 128 234 116 227 107C224 116 218 122 210 125C212 118 212 112 210 106C198 120 184 127 170 126C164 130 160 135 158 142Z",
  short: "M160 126C150 92 172 64 202 64C236 64 248 94 238 126C235 114 230 106 222 101C212 108 196 104 188 98C184 106 172 104 168 108C163 113 161 119 160 126Z",
  bob: "M152 168C138 104 158 62 200 62C242 62 260 104 246 168C238 156 235 134 230 112C212 118 188 116 172 108C168 130 162 154 152 168Z",
  parted: "M154 156C144 104 160 64 200 64C240 64 254 104 244 156C240 132 226 112 200 90C184 114 160 128 154 156Z",
  flame: "M160 130C146 102 154 82 168 72L156 48L182 58L188 20L206 50L230 22L228 58L252 48L240 80C250 96 246 114 238 130C234 116 226 106 216 100L206 114L196 98L184 116L176 100C168 108 162 118 160 130Z",
  crest: "M176 106C164 84 170 52 192 34C190 46 196 50 204 46C212 40 222 40 230 34C228 50 236 62 228 82C226 94 222 100 218 106C206 98 188 98 176 106Z",
  curls: "M156 134C142 130 142 112 152 106C146 92 158 78 170 80C172 64 192 60 200 70C210 58 230 64 230 80C244 78 254 94 246 106C256 114 254 130 242 134C240 124 236 116 228 112C222 120 212 118 208 110C202 120 190 118 186 110C180 120 170 118 166 114C160 120 157 126 156 134Z",
};
/** A few locks laid over the edge of a hat, so that it sits on the head. */
const LOCKS = "M161 100C150 114 147 136 153 158C158 146 162 132 172 114ZM238 100C249 114 252 136 246 158C241 146 237 132 226 114Z";

const pick = <T,>(v: By<T> | undefined, f: boolean): T | undefined => (v && typeof v === "object" && "m" in v ? (f ? v.f : v.m) : (v as T | undefined));

function Eyes({ def, c }: { def: HeroDef; c: Ctx }) {
  const lids = c.f ? "M167 139C173 124 189 124 195 138M204 138C210 124 224 124 230 139M167 139L161 133M230 139L236 133" : "M168 139C175 126 189 127 195 139M204 139C210 127 223 126 230 139";
  const white = c.f ? "M169 138C174 125 189 125 194 139C189 149 175 150 169 138ZM205 139C210 125 223 125 228 138C223 150 210 149 205 139Z" : "M170 139C176 128 188 129 194 140C188 148 176 148 170 139ZM205 140C211 129 222 128 228 139C222 148 211 148 205 140Z";
  const brow = { bold: "M165 124L192 131M206 131L232 123", calm: "M169 121C177 117 186 118 192 122M207 122C213 118 222 117 229 121", sly: "M168 126L192 126M207 120C214 114 224 116 231 122", happy: "M168 119C175 112 186 113 192 118M207 118C213 113 224 112 230 119" }[def.mood ?? "calm"];
  return (
    <>
      <F d={white} c={def.glow ? def.iris : "#fff8ec"} />
      {!def.glow && [181.5, 216].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={138.5} rx={6} ry={c.f ? 8.5 : 7} fill={def.iris} />
          <circle cx={x} cy={138.5} r={3} fill={INK} />
          <circle cx={x - 2.4} cy={135} r={2} fill="#fff" />
        </g>
      ))}
      {def.glow && <F d="M176 137C180 133 186 133 189 138M210 138C214 133 220 133 223 137" c="#ffffff" o={0.9} />}
      <L d={lids} w={3.6} />
      <L d={brow} c={c.f ? shift(c.hair, -0.45) : INK} w={c.f ? 3.6 : 5} />
    </>
  );
}

function Face({ def, c }: { def: HeroDef; c: Ctx }) {
  const kind = def.face ?? "human";
  const beast = kind === "cat" || kind === "dog" || kind === "panda";
  const d = kind === "skull" ? FACE.skull : beast ? FACE.beast : c.f ? FACE.f : FACE.m;
  const lo = shift(c.skin, -0.28);
  const hi = shift(c.skin, 0.4);
  const smile = def.mood === "happy" ? "M184 160C190 172 208 172 214 160Z" : null;
  return (
    <>
      {(def.ears ?? "round") === "pointed" && !beast && <><P d="M168 132C152 118 136 114 120 112C126 132 144 150 170 152Z" c={c.skin} /><P d="M229 132C246 118 262 114 278 112C272 132 254 150 227 152Z" c={c.skin} /><L d="M136 122C148 128 158 134 164 142M262 122C250 128 240 134 234 142" c={lo} /></>}
      {(def.ears ?? "round") === "round" && kind === "human" && <><P d="M168 134C156 126 152 138 156 148C160 156 166 156 170 152Z" c={c.skin} /><P d="M229 134C241 126 245 138 241 148C237 156 231 156 227 152Z" c={c.skin} /></>}
      <clipPath id={`${c.id}-face`}><path d={d} /></clipPath>
      <F d={d} c={c.skin} />
      <g clipPath={`url(#${c.id}-face)`}>
        <F d="M218 80H244V190H192C214 172 226 130 218 80Z" c="#4a1020" o={0.22} />
        <F d="M156 80H240V112C216 104 182 104 156 118Z" c="#4a1020" o={0.24} />
        {kind === "panda" && <F d="M164 134C166 120 188 120 196 134C200 148 184 160 172 154C166 150 163 142 164 134ZM234 134C232 120 210 120 202 134C198 148 214 160 226 154C232 150 235 142 234 134Z" c="#332d30" />}
        {kind === "dog" && <F d="M200 80C216 80 236 92 238 122C240 144 226 156 212 152C200 146 198 110 200 80Z" c={shift(c.skin, -0.34)} />}
        {kind !== "skull" && def.marks?.(c)}
        <Lit d={d} />
      </g>
      <L d={d} w={3.2} />
      {kind === "skull" ? (
        <>
          <F d="M170 132C172 120 190 122 194 134C194 146 176 152 171 142ZM204 134C208 122 226 120 228 132C228 144 208 150 204 144Z" c={INK} />
          <circle cx={184} cy={136} r={4.5} fill={def.iris} /><circle cx={214} cy={136} r={4.5} fill={def.iris} />
          <F d="M199 146L193 157H205Z" c={INK} />
          <L d="M180 166H217M188 160V173M196 160V175M204 160V175M212 160V173" w={2.4} />
          {def.marks?.(c)}
        </>
      ) : (
        <>
          <Eyes def={def} c={c} />
          {beast ? (
            <>
              <F d="M199 150C186 148 178 158 182 166C186 174 194 172 199 168C204 172 212 174 216 166C220 158 212 148 199 150Z" c={hi} />
              <F d="M191 149C195 145 203 145 207 149C206 156 202 158 199 159C196 158 192 156 191 149Z" c={INK} />
              <L d="M199 159V165C195 171 189 171 186 167M199 165C203 171 209 171 212 167" w={2.8} />
              {kind === "cat" && <L d="M172 158L146 154M172 164L148 168M226 158L252 154M226 164L250 168" w={2} o={0.7} />}
              {kind === "dog" && <F d="M186 169L189 177L193 171ZM212 169L209 177L205 171Z" c="#fff8ec" />}
            </>
          ) : (
            <>
              <L d="M198 146L195 154L200 155" c={lo} w={2.6} />
              {smile ? <><F d={smile} c="#7c2434" /><L d="M184 160C190 172 208 172 214 160Z" w={2.8} /></> : <L d={def.mood === "sly" ? "M186 166C194 170 204 168 213 160" : c.f ? "M189 166C195 170 203 170 209 166" : "M185 165C193 170 205 170 213 164"} w={2.9} />}
              {c.f && <F d="M170 152C174 150 180 151 182 154C178 157 172 156 170 152ZM216 154C218 151 224 150 228 152C226 156 220 157 216 154Z" c="#d2503f" o={0.35} />}
            </>
          )}
        </>
      )}
    </>
  );
}

/** The ears of a beast stand over its hair. */
function BeastEars({ kind, c }: { kind: HeroDef["face"]; c: Ctx }) {
  if (kind === "cat") return <><P d="M166 100L146 44L190 76Z" c={c.skin} /><P d="M232 100L252 44L208 76Z" c={c.skin} /><F d="M167 88L155 58L179 77ZM231 88L243 58L219 77Z" c="#e58f86" /></>;
  if (kind === "dog") return <><P d="M178 78C150 66 128 84 124 116C122 142 132 162 146 160C156 154 156 124 178 78Z" c={shift(c.skin, -0.34)} /><P d="M220 78C248 66 270 84 274 116C276 142 266 162 252 160C242 154 242 124 220 78Z" c={shift(c.skin, -0.34)} /><F d="M164 86C146 92 136 112 138 134C146 118 152 100 164 86ZM234 86C252 92 262 112 260 134C252 118 246 100 234 86Z" c={shift(c.skin, -0.5)} o={0.6} /></>;
  if (kind === "panda") return <>{[158, 240].map((x) => <g key={x}><circle cx={x} cy={76} r={19} fill="#2f2a2c" stroke={INK} /><circle cx={x} cy={78} r={9} fill="#5a5054" /></g>)}</>;
  return null;
}

/** Arms, torso, legs and head put together, dressed by the class' definition. `worn` lays the picture of a hat, a shield, a pet or a mount. */
export function Rig({ def, sex, look, cape, worn, bare, id }: { def: HeroDef; sex: "m" | "f"; look: Look; cape?: Tint; worn: (slot: "hat" | "shield") => ReactNode; /** Wears nothing yet: the class shows its sign in the free hand. */ bare: boolean; id: string }) {
  const f = sex === "f";
  const [skin, hair, main, trim, detail, legs] = look;
  const c: Ctx = { f, skin, hair, main, trim, detail, legs, id };
  const build = def.build ?? "slim";
  const body = f && build !== "stout" ? BODY.woman : BODY[build].m;
  const [armL, armR] = ARM[build === "strong" && !f ? "m" : f ? "f" : "m"];
  const lo = shift(skin, -0.24);
  const glove = def.glove?.(c);
  const sleeve = def.sleeve?.(c);
  const boots = def.boots?.(c) ?? detail;
  const cuff = def.cuff?.(c) ?? shift(boots, 0.35);
  const back = pick(def.hairBack, f);
  const front = pick(def.hair, f);
  const hat = worn("hat");
  const arm = (d: string, k: "l" | "r") => (
    <>
      <clipPath id={`${id}-${k}`}><path d={d} /></clipPath>
      <F d={d} c={skin} />
      <g clipPath={`url(#${id}-${k})`}>
        {sleeve && <><path d="M60 180H340V238L282 252L232 236L170 236L112 252L60 238Z" fill={sleeve} /><L d="M112 252L170 236M282 252L232 236" c={shift(sleeve, -0.4)} w={5} /></>}
        {def.arms?.(c)}
        {glove && <><path d="M50 262L122 268L112 330H50ZM350 262L276 268L286 330H350Z" fill={glove} /><L d="M58 258L124 274M344 258L274 274" c={shift(glove, 0.35)} w={7} /></>}
        <F d={k === "l" ? "M168 222C152 246 136 262 118 280C108 292 102 300 98 310L122 314L182 244Z" : "M330 262C326 250 306 236 300 220L288 226C300 246 306 262 306 310H334Z"} c="#160a1c" o={0.2} />
        <Lit d={d} />
      </g>
      <L d={d} w={3.2} />
    </>
  );
  const fist = glove ?? skin;
  return (
    <>
      <Pivot x={200} y={306} k="upper">
        {def.back?.(c)}
        {cape && <Cape tint={cape} id={id} />}
        {back && <P d={HAIR_BACK[back]} c={shift(hair, -0.16)} />}
      </Pivot>

      <P d={LEGS[sex]} c={legs} />
      <F d="M204 330C216 364 228 400 236 432L268 426C266 408 264 394 260 378C256 352 248 326 238 304L214 306Z" c="#160a1c" o={0.24} />
      {def.legs?.(c)}
      <P d="M130 388L176 393C174 420 174 434 172 446C160 456 124 458 104 452C98 442 108 432 126 426C130 416 130 402 130 388Z" c={boots} />
      <P d="M226 393L270 388C272 404 274 420 282 426C300 432 310 442 304 452C284 458 248 456 236 446C234 430 230 410 226 393Z" c={boots} />
      <F d="M104 452C98 444 104 436 114 431C120 441 146 445 173 441L172 446C160 456 124 458 104 452ZM304 452C310 444 304 436 294 431C288 441 262 445 235 441L236 446C248 456 284 458 304 452Z" c="#160a1c" o={0.35} />
      <P d="M126 384L180 390L177 403L126 397ZM222 390L274 384L275 397L225 403Z" c={cuff} />

      <Pivot x={200} y={306} k="upper">
      <g transform="rotate(-4 200 306)">
        <Pivot x={158} y={198} k="armL">{arm(armL, "l")}</Pivot>
        <Pivot x={242} y={198} k="armR">{arm(armR, "r")}</Pivot>
        <P d={f ? "M186 166H214L216 194C206 202 194 202 184 194Z" : "M180 164H218L224 194C210 204 190 204 176 194Z"} c={lo} />
        <clipPath id={`${id}-body`}><path d={body} /></clipPath>
        <F d={body} c={skin} />
        <g clipPath={`url(#${id}-body)`}>
          {def.torso(c)}
          <F d="M226 180H276V320H206C228 284 238 240 226 180Z" c="#160a1c" o={0.2} />
          <F d="M168 184C184 204 216 204 232 184V198C214 214 186 214 168 198Z" c="#160a1c" o={0.24} />
          <Lit d={body} />
        </g>
        <L d={body} w={3.2} />
      </g>
      {def.skirt?.(c)}
      {def.belt ? def.belt(c) : <P d="M160 292C184 302 216 302 240 292L242 308C216 319 184 319 158 308Z" c={detail} />}
      <g transform="rotate(-4 200 306)">
        {def.over?.(c)}
        <Pivot x={200} y={196} k="head">
        <g transform="rotate(6 200 176) translate(200 182) scale(1.14) translate(-200 -182)">
          <Face def={def} c={c} />
          {front && (
            <>
              <P d={HAIR_FRONT[front]} c={hair} />
              <L d="M174 88C184 78 202 74 216 82" c={shift(hair, 0.4)} w={5} o={0.8} />
            </>
          )}
          <BeastEars kind={def.face} c={c} />
          {def.headKeep?.(c)}
          {hat ? <>{hat}{front && front !== "crest" && <P d={LOCKS} c={hair} />}</> : def.headgear?.(c)}
        </g>
        </Pivot>
        <Pivot x={242} y={198} k="armR">
          <P d="M280 292C290 284 308 286 318 294C322 304 318 316 308 320C296 324 284 320 280 312Z" c={fist} />
          {worn("shield")}
        </Pivot>
        <Pivot x={158} y={198} k="armL">
          {bare && <Pivot x={84} y={306} k="wrist">{def.sign?.(c)}</Pivot>}
          <P d="M66 290C74 282 92 284 102 294C106 304 102 318 92 322C80 326 68 320 64 310C62 302 62 296 66 290Z" c={fist} />
          <L d="M66 298C74 296 82 298 88 302M65 306C72 304 80 306 86 310M69 315C74 313 80 314 84 317" c={shift(fist, -0.3)} w={2.6} />
        </Pivot>
      </g>
      </Pivot>
    </>
  );
}

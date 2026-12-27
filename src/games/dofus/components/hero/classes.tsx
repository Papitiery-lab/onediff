import { Dot, F, Glow, INK, L, P, shift } from "./parts";
import type { Ctx, HeroDef } from "./rig";
import * as S from "./shapes";

const pads = (c: Ctx, main: string, edge: string) => (
  <>
    <P d={S.PAD_L} c={main} /><P d={S.PAD_R} c={main} />
    <L d="M108 236C122 226 142 220 160 220M292 236C278 226 258 220 240 220" c={edge} w={5} />
    <L d="M122 204C130 196 142 194 152 198M278 204C270 196 258 194 248 198" c={shift(main, 0.4)} w={4} />
  </>
);
/** A straight stick held in the free hand, tilted outwards. */
const stick = (c: string, top = 160, foot = 430) => (
  <>
    <L d={`M78 ${top}L92 ${foot}`} w={13} />
    <L d={`M78 ${top}L92 ${foot}`} c={c} w={7.5} />
    <L d={`M76.5 ${top + 4}L90 ${foot - 6}`} c={shift(c, 0.4)} w={2} />
  </>
);
const buckle = (belt: string, metal: string) => (
  <>
    <P d="M160 291C184 301 216 301 240 291L243 309C216 320 184 320 157 309Z" c={belt} />
    <P d="M188 296H212V318H188Z" c={metal} />
    <F d="M194 302H206V312H194Z" c={belt} />
  </>
);
const star = (x: number, y: number, r: number, c: string) => <F d={`M${x} ${y - r}L${x + r * 0.28} ${y - r * 0.28}L${x + r} ${y}L${x + r * 0.28} ${y + r * 0.28}L${x} ${y + r}L${x - r * 0.28} ${y + r * 0.28}L${x - r} ${y}L${x - r * 0.28} ${y - r * 0.28}Z`} c={c} />;

/**
 * Our own drawings of the twenty classes: each one starts from what the class does in a fight. The colours are the class' own, the
 * characters, clothes and signs are 1DIFF's: nothing is traced from the game's pictures.
 */
export const HEROES: Record<string, HeroDef> = {
  /* The guardian: a heavy mantle, and a glyph that holds the blows back. */
  feca: {
    iris: "#4f8a5b", mood: "calm", hair: { m: "short", f: "bob" }, build: "strong",
    sleeve: (c) => c.trim, glove: (c) => c.detail, boots: (c) => c.detail,
    torso: (c) => <><F d={S.ALL} c={c.main} /><F d={S.NECK} c={shift(c.trim, 0.65)} /><L d="M200 216V300M172 236H228M176 262H224" c={shift(c.main, -0.35)} w={4} /><Dot x={200} y={236} r={7} c="#ffd98a" /><Dot x={200} y={262} r={7} c="#ffd98a" /></>,
    skirt: (c) => <><P d={c.f ? S.ROBE : S.COAT} c={c.main} /><P d={S.TABARD} c={c.trim} /><L d="M182 308L178 376L200 387L222 376L218 308" c="#ffd98a" w={4} /><F d="M200 326L214 346L200 368L186 346Z" c="#ffd98a" /></>,
    belt: (c) => buckle(c.detail, "#ffd98a"),
    over: (c) => <><P d="M156 184C130 188 108 206 100 240C126 232 150 236 172 248L200 226L228 248C250 236 274 232 300 240C292 206 270 188 244 184C228 202 172 202 156 184Z" c={c.trim} /><L d="M108 230C130 224 152 228 172 238L200 216L228 238C248 228 270 224 292 230" c="#ffd98a" w={4} /></>,
    headKeep: (c) => <><P d="M160 112C182 100 216 100 238 112L236 122C214 112 184 112 162 122Z" c="#ffd98a" /><P d="M200 98L208 110L200 122L192 110Z" c={c.trim} /></>,
    sign: () => <><Glow x={78} y={208} r={58} c="#8df0c0" /><L d="M78 160L120 184V232L78 256L36 232V184Z" c="#d8ffe9" w={5} /><L d="M78 174L108 191V225L78 242L48 225V191Z" c="#8df0c0" w={3} /><L d="M78 174V242M48 191L108 225M108 191L48 225" c="#8df0c0" w={2.5} o={0.8} /><Dot x={78} y={208} r={9} c="#f4fff8" ink={false} /></>,
  },
  /* The beast tamer: horns, furs, and a young spirit that follows everywhere. */
  osamodas: {
    iris: "#e08a1e", mood: "sly", hair: { m: "swept", f: "parted" }, hairBack: { m: "mane", f: "long" }, ears: "pointed",
    glove: (c) => c.trim, boots: (c) => c.trim, cuff: () => "#efe3c8",
    back: (c) => <><L d="M236 330C300 350 338 330 326 292C322 278 308 280 308 292" w={17} /><L d="M236 330C300 350 338 330 326 292C322 278 308 280 308 292" c={c.main} w={11} /><P d="M298 296L306 270L320 292Z" c={c.detail} /></>,
    torso: (c) => <><F d={S.VEST} c={c.main} />{c.f && <F d="M140 214C176 232 224 232 260 214V262C224 250 176 250 140 262Z" c={c.main} />}<L d="M176 180L190 318M224 180L210 318" c={c.detail} w={5} /><L d="M182 240L218 240M184 258L216 258" c={c.trim} w={4} /></>,
    skirt: (c) => <><P d={S.TORN} c={c.main} /><P d="M178 300H222L214 356L200 372L186 356Z" c={c.trim} /><L d="M192 318L200 332L208 318M192 336L200 350L208 336" c={c.detail} w={4} /></>,
    belt: (c) => buckle(c.trim, c.detail),
    over: (c) => <><P d={S.FUR} c="#efe3c8" /><F d="M140 220L156 214L166 226L186 220L200 232L214 220L234 226L244 214L260 220L252 234L234 236L224 248L214 234L200 246L186 234L176 248L166 236L148 234Z" c="#b9a680" o={0.6} /><P d="M192 226L200 250L208 226Z" c={c.detail} /></>,
    marks: (c) => <F d="M168 150L186 152L170 158ZM232 150L214 152L230 158Z" c={c.main} />,
    headKeep: () => <>{["M168 88C150 84 140 66 146 44C154 60 170 66 184 74Z", "M230 88C248 84 258 66 252 44C244 60 228 66 214 74Z"].map((d) => <P key={d} d={d} c="#f4e6c6" />)}<L d="M150 62L160 58M156 74L168 66M248 62L238 58M242 74L230 66" c="#a98e5c" w={2.5} /></>,
    sign: (c) => <><Glow x={76} y={214} r={56} c="#7fe6e0" /><P d="M40 196C22 184 18 206 28 220ZM112 196C130 184 134 206 124 220Z" c="#bff7f2" /><P d="M76 176C104 176 118 200 114 224C110 246 92 250 82 262C80 270 88 276 80 284C68 278 66 264 62 254C46 248 38 238 38 222C36 198 50 176 76 176Z" c={shift(c.main, 0.35)} /><P d="M54 184L48 160L68 176ZM98 184L104 160L84 176Z" c="#f4e6c6" /><ellipse cx={62} cy={214} rx={8} ry={10} fill={INK} /><ellipse cx={92} cy={214} rx={8} ry={10} fill={INK} /><Dot x={59} y={210} r={3} c="#fff" ink={false} /><Dot x={89} y={210} r={3} c="#fff" ink={false} /><L d="M68 232C74 238 82 238 86 232" w={3} /></>,
  },
  /* The treasure hunter: old, stubborn, loaded like a mule. */
  enutrof: {
    iris: "#5d7fa8", mood: "happy", build: "stout", hair: { m: null, f: "bob" }, hairBack: { m: null, f: "puff" },
    sleeve: (c) => c.trim, glove: (c) => c.detail, boots: (c) => c.detail,
    back: (c) => <><P d="M250 176C296 168 330 206 326 262C324 304 288 322 246 312Z" c="#a9713c" /><P d="M246 170C262 156 286 158 300 174L292 192C276 184 260 184 248 190Z" c="#c08a50" /><L d="M262 206C276 230 278 268 264 296M296 196C308 222 308 262 296 292" c="#6d4422" w={3} /><Dot x={284} y={164} r={10} c="#ffd257" /><Dot x={266} y={158} r={8} c="#ffe28a" /><P d="M296 150L308 162L298 176L284 164Z" c="#6fd6ef" />{c.f ? null : null}</>,
    torso: (c) => <><F d={S.ALL} c={c.trim} /><F d={S.VEST} c={c.main} /><L d="M200 200V300" c={shift(c.trim, -0.4)} w={3} /><Dot x={200} y={226} r={5} c="#ffd257" /><Dot x={200} y={250} r={5} c="#ffd257" /><Dot x={200} y={274} r={5} c="#ffd257" /><L d="M156 186L244 300" w={13} /><L d="M156 186L244 300" c={c.detail} w={8} /></>,
    skirt: (c) => <><P d={c.f ? S.ROBE : S.SKIRT} c={c.main} /><P d="M170 302H230L238 364C214 374 186 374 162 364Z" c={c.trim} /><P d="M184 326H216V350C206 358 194 358 184 350Z" c={shift(c.trim, -0.25)} /><Dot x={194} y={326} r={6} c="#ffd257" /><Dot x={206} y={323} r={6} c="#ffe28a" /></>,
    belt: (c) => buckle(c.detail, "#ffd257"),
    over: (c) => <P d={S.SCARF} c={shift(c.trim, 0.1)} />,
    headKeep: (c) => <>{!c.f && <><P d="M164 148C160 176 168 208 198 226C228 208 238 176 234 148C228 160 218 162 212 158C204 152 194 152 186 158C180 162 170 160 164 148Z" c={c.hair} /><P d="M198 156C186 148 172 152 164 164C176 168 190 168 198 162C206 168 222 168 234 164C226 152 210 148 198 156Z" c={shift(c.hair, 0.35)} /><L d="M182 176C184 190 190 202 198 210M214 176C212 190 206 202 200 210" c={shift(c.hair, -0.3)} w={2.5} /><L d="M164 122C172 112 184 114 194 122M206 122C214 114 226 112 236 122" c={shift(c.hair, 0.1)} w={7} /></>}<circle cx={182} cy={138} r={14} stroke="#d9a441" strokeWidth={4} /><circle cx={216} cy={138} r={14} stroke="#d9a441" strokeWidth={4} /><L d="M196 136H202" c="#d9a441" w={4} /></>,
    headgear: (c) => <><P d={S.CAP} c={c.detail} /><P d="M146 114C166 96 232 96 252 114C230 110 168 110 146 114Z" c={shift(c.detail, -0.2)} /><Dot x={200} y={82} r={13} c="#fff3b8" /><Glow x={200} y={82} r={30} c="#fff3b8" /></>,
    sign: () => <>{stick("#9a6a3a", 220, 424)}<P d="M54 216H100L104 172C102 146 90 130 74 122C58 134 50 150 50 174Z" c="#b9c4cc" /><F d="M74 122C90 130 102 146 104 172L100 216H78Z" c="#7d8b96" /><L d="M50 214H102" c="#e9f0f4" w={3} /></>,
  },
  /* The assassin: a bone mask under a hood, two blades. */
  sram: {
    iris: "#ff6b57", face: "skull", hair: null, hairBack: { m: null, f: "tail" }, ears: "none",
    sleeve: (c) => c.main, glove: (c) => c.trim, boots: (c) => c.trim, cuff: (c) => c.main,
    torso: (c) => <><F d={S.ALL} c={shift(c.main, -0.35)} /><L d="M130 200L270 262M130 222L270 284M270 200L130 262M270 222L130 284" c={c.main} w={7} /><L d="M168 240C184 248 216 248 232 240M172 256C186 264 214 264 228 256M176 272C188 280 212 280 224 272" c={c.legs} w={5} /><L d="M200 236V284" c={c.legs} w={5} /></>,
    skirt: (c) => <><P d={S.TORN} c={c.main} /><L d="M168 308L160 346M232 308L240 346" c={shift(c.main, -0.4)} w={3} /></>,
    belt: (c) => <><P d="M160 291C184 301 216 301 240 291L243 309C216 320 184 320 157 309Z" c={c.trim} /><P d="M222 300L240 298L246 346L236 356L228 346Z" c={shift(c.trim, 0.2)} /><Dot x={200} y={306} r={11} c={c.legs} /><Dot x={196} y={304} r={2.6} c={INK} ink={false} /><Dot x={204} y={304} r={2.6} c={INK} ink={false} /></>,
    over: (c) => <><P d={S.SCARF} c={shift(c.main, -0.1)} /><P d="M232 208C262 214 290 236 296 270C280 262 262 256 246 254C238 240 232 224 232 208Z" c={c.main} /></>,
    headgear: (c) => <><P d={S.HOOD} c={c.main} /><F d="M226 184C242 150 238 104 198 98C222 106 230 150 220 180Z" c={INK} o={0.35} /><L d="M164 80C178 66 212 62 230 76" c={shift(c.main, 0.4)} w={5} /></>,
    legs: (c) => <L d="M144 360L182 366M140 374L178 380M224 366L258 360M228 380L262 374" c={c.trim} w={5} />,
    sign: (c) => <><P d="M74 292L62 184L78 150L100 188L96 292Z" c="#dfe8ee" /><F d="M78 150L100 188L96 292H86Z" c="#8fa3b1" /><P d="M58 280H112V292H58Z" c={c.detail} /><path d="M46 250C22 236 14 206 24 178" stroke="#ff6b57" strokeWidth={4} opacity={0.55} /></>,
  },
  /* The clock keeper: wrapped in time itself, a dial floats over the hand. */
  xelor: {
    iris: "#ffd54a", glow: true, ears: "none", hair: { m: null, f: "bob" }, mood: "bold",
    sleeve: (c) => c.main, glove: () => "#e6dcc0", boots: (c) => c.trim, cuff: (c) => c.detail,
    back: (c) => <><circle cx={208} cy={196} r={104} fill={shift(c.trim, 0.1)} stroke={INK} strokeWidth={3.2} /><circle cx={208} cy={196} r={90} fill="none" stroke={c.detail} strokeWidth={6} />{Array.from({ length: 12 }, (_, i) => <path key={i} d="M208 86L216 104H200Z" fill={c.detail} stroke={INK} strokeWidth={2.4} transform={`rotate(${i * 30} 208 196)`} />)}</>,
    torso: (c) => <><F d={S.ALL} c={c.main} /><F d="M184 180H216V330H184Z" c="#e6dcc0" /><L d="M182 210L218 220M182 230L218 240M182 250L218 260M182 270L218 280" c="#a89b78" w={3} /><L d="M184 180V320M216 180V320" c={c.detail} w={5} /></>,
    skirt: (c) => <><P d={S.ROBE} c={c.main} /><P d={S.TABARD} c="#e6dcc0" /><L d="M150 330C142 354 136 380 132 404M250 330C258 354 264 380 268 404" c={c.detail} w={4} /><circle cx={200} cy={346} r={16} fill={c.detail} stroke={INK} /><L d="M200 346V335M200 346L208 350" w={3.4} /></>,
    belt: (c) => buckle(c.trim, c.detail),
    over: (c) => <><P d={S.COLLAR} c={c.main} /><L d="M160 164C172 182 188 194 200 200C212 194 228 182 240 164" c={c.detail} w={4} /></>,
    marks: () => <><F d="M150 80H250V124H150ZM150 152H250V196H150Z" c="#e6dcc0" /><L d="M156 98L244 110M156 114L244 104M160 160L240 156M162 170L236 172" c="#a89b78" w={3} /></>,
    headgear: (c) => <><P d="M158 112C152 76 172 58 200 58C228 58 246 76 240 112C216 102 182 102 158 112Z" c={c.main} /><P d="M200 24L212 46L200 68L188 46Z" c={c.detail} /><L d="M158 110C182 100 216 100 240 110" c={c.detail} w={6} /></>,
    sign: (c) => <><Glow x={76} y={218} r={60} c="#ffd54a" /><circle cx={76} cy={218} r={42} fill="#fff6d8" stroke={INK} strokeWidth={3.2} /><circle cx={76} cy={218} r={38} fill="none" stroke={c.detail} strokeWidth={6} />{Array.from({ length: 12 }, (_, i) => <path key={i} d="M76 188V194" stroke={INK} strokeWidth={i % 3 ? 2 : 4} transform={`rotate(${i * 30} 76 218)`} />)}<L d="M76 218V194M76 218L94 228" w={4.5} /><Dot x={76} y={218} r={4} c={INK} /></>,
  },
  /* The gambler: a cat with cards up the sleeve. */
  ecaflip: {
    iris: "#4fae5c", face: "cat", mood: "sly", hair: { m: "spiky", f: "swept" }, hairBack: { m: null, f: "tail" },
    glove: (c) => c.trim, boots: (c) => c.detail, cuff: (c) => c.trim,
    back: (c) => <><L d="M232 330C290 366 348 338 336 276C332 254 314 250 308 266" w={21} /><L d="M232 330C290 366 348 338 336 276C332 254 314 250 308 266" c={c.skin} w={15} /><L d="M336 290C338 268 326 248 312 256" c={c.main} w={15} /></>,
    torso: (c) => <><F d="M178 200C186 232 188 270 184 310H216C212 270 214 232 222 200Z" c={shift(c.skin, 0.4)} /><F d={S.VEST} c={c.main} />{c.f && <F d="M140 220C176 236 224 236 260 220V256C224 248 176 248 140 256Z" c={c.trim} />}<L d="M176 180L190 318M224 180L210 318" c="#ffd98a" w={5} /></>,
    skirt: (c) => <><P d={c.f ? S.SKIRT : S.TORN} c={c.trim} /><P d="M200 322L214 342L200 364L186 342Z" c={c.main} /></>,
    belt: (c) => buckle(c.detail, "#ffd98a"),
    over: (c) => <><P d={S.SCARF} c={c.trim} /><P d="M176 210C160 230 156 254 164 276L180 268C178 250 182 232 192 218Z" c={shift(c.trim, -0.15)} /><Dot x={200} y={214} r={9} c="#ffd257" /></>,
    marks: (c) => <><F d="M199 80L192 116H206ZM174 86L180 114L186 86ZM224 86L218 114L212 86Z" c={c.main} /><F d="M156 144L172 148L158 154ZM242 144L226 148L240 154Z" c={c.main} /></>,
    sign: () => <>{[[-34, "#fff6e4", "♦"], [-8, "#fff6e4", "♠"], [18, "#fff6e4", "♥"]].map(([r, bg, suit]) => <g key={r} transform={`rotate(${r} 84 300)`}><rect x={58} y={190} width={52} height={78} rx={7} fill={String(bg)} stroke={INK} strokeWidth={3.2} /><rect x={64} y={196} width={40} height={66} rx={4} fill="none" stroke="#d9a441" strokeWidth={2} />{suit === "♠" ? <F d="M84 210C96 224 102 230 98 238C94 244 88 242 86 238L90 250H78L82 238C80 242 74 244 70 238C66 230 72 224 84 210Z" c={INK} /> : suit === "♦" ? <F d="M84 208L100 229L84 250L68 229Z" c="#d8392f" /> : <F d="M84 250C68 236 62 226 68 216C74 208 82 212 84 220C86 212 94 208 100 216C106 226 100 236 84 250Z" c="#d8392f" />}</g>)}</>,
  },
  /* The healer: small wings, a leaf dress, a word that mends. */
  eniripsa: {
    iris: "#a45a24", mood: "happy", ears: "pointed", hair: { m: "curls", f: "parted" }, hairBack: { m: null, f: "twin" },
    glove: () => "#f7ead0", boots: (c) => c.detail, cuff: () => "#f7ead0",
    back: () => <><P d="M190 214C150 150 84 112 34 130C22 168 50 214 104 228C70 236 54 262 64 288C108 300 160 276 194 236Z" c="#f3f7d4" /><P d="M210 214C250 150 316 112 366 130C378 168 350 214 296 228C330 236 346 262 336 288C292 300 240 276 206 236Z" c="#f3f7d4" /><L d="M186 214C140 176 92 154 52 146M182 224C140 214 104 200 70 180M184 232C144 246 108 262 80 276M214 214C260 176 308 154 348 146M218 224C260 214 296 200 330 180M216 232C256 246 292 262 320 276" c="#b9c77c" w={3} /></>,
    torso: (c) => <><F d={S.ALL} c={c.main} /><F d={S.NECK} c={c.skin} /><F d="M130 318C140 262 170 240 200 262C230 240 260 262 270 318Z" c={shift(c.main, 0.25)} /><L d="M180 184L200 218L220 184" c="#fff3d6" w={5} /><L d="M200 222V296" c={shift(c.main, -0.3)} w={3} /></>,
    skirt: (c) => <><P d={S.PETALS} c={c.main} /><L d="M168 312C158 330 152 348 152 366M196 316V374M226 314C234 334 238 354 234 372" c={shift(c.main, 0.35)} w={3} /></>,
    belt: (c) => <><P d="M160 291C184 301 216 301 240 291L243 307C216 318 184 318 157 307Z" c={c.trim} /><P d="M200 318C184 306 180 296 186 290C192 284 199 288 200 294C201 288 208 284 214 290C220 296 216 306 200 318Z" c="#ff8a8a" /></>,
    over: (c) => <><P d="M160 190C140 186 116 198 110 222C126 218 138 222 146 232C152 222 160 214 170 212ZM240 190C260 186 284 198 290 222C274 218 262 222 254 232C248 222 240 214 230 212Z" c={c.f ? "#fff3d6" : c.detail} /></>,
    headgear: (c) => <>{[164, 182, 200, 218, 236].map((x, i) => <P key={x} d={`M${x} ${104 - Math.abs(2 - i) * -5}C${x - 13} 92 ${x - 8} 74 ${x} ${66 + Math.abs(2 - i) * 6}C${x + 8} 74 ${x + 13} 92 ${x} ${104 - Math.abs(2 - i) * -5}Z`} c={i % 2 ? "#fff3d6" : c.detail} />)}<Dot x={200} y={106} r={7} c="#ff8a8a" /></>,
    sign: () => <>{stick("#c98b46", 204, 380)}<Glow x={76} y={178} r={52} c="#ff9d9d" /><P d="M76 214C44 190 34 170 46 154C58 142 72 148 76 162C80 148 94 142 106 154C118 170 108 190 76 214Z" c="#ff7f86" /><F d="M54 164C58 156 64 156 68 160C62 162 58 168 58 174Z" c="#fff" />{star(38, 210, 11, "#fff3b8")}{star(118, 142, 9, "#fff3b8")}</>,
  },
  /* The warrior: runs in first, thinks later. */
  iop: {
    iris: "#c4571c", mood: "bold", build: "strong", hair: { m: "flame", f: "swept" }, hairBack: { m: null, f: "tail" },
    glove: (c) => c.trim, boots: (c) => c.trim, cuff: () => "#ffd98a",
    torso: (c) => <>{c.f ? <F d="M130 204C160 214 240 214 270 204V262C236 250 164 250 130 262Z" c={c.main} /> : <F d="M130 190H200L266 318H130Z" c={c.main} />}<L d={c.f ? "M144 232C176 244 224 244 256 232" : "M200 190L262 310"} c={c.trim} w={8} />{!c.f && <L d="M206 238C220 246 236 244 248 234M222 268C230 270 236 268 240 264" c={shift(c.skin, -0.25)} w={4} />}<P d="M178 216L200 206L222 216L216 244L200 254L184 244Z" c={c.trim} /><F d="M200 214L206 226L200 244L194 226Z" c="#ffd98a" /></>,
    skirt: (c) => <><P d={S.SKIRT} c={c.main} /><P d="M170 300H230L222 372L200 390L178 372Z" c={c.trim} /><L d="M182 310L188 364L200 374L212 364L218 310" c="#ffd98a" w={4} /></>,
    belt: (c) => buckle(c.detail === c.trim ? "#6b4128" : c.detail, "#ffd98a"),
    over: (c) => <>{pads(c, c.trim, "#ffd98a")}<P d="M104 214L78 196L112 196ZM296 214L322 196L288 196Z" c="#fff3d6" /><P d={S.SCARF} c={shift(c.trim, 0.12)} /></>,
    marks: () => <L d="M172 146L184 158M170 152L180 162" c="#b8452e" w={2.6} />,
    headKeep: (c) => <><P d="M160 114C182 102 216 102 238 114L236 126C214 114 184 114 162 126Z" c={c.trim} />{!c.f && <P d="M236 116C256 116 270 126 278 142C262 140 248 134 236 126Z" c={c.trim} />}</>,
    sign: () => <><P d="M70 286L48 146L62 92L96 134L104 284Z" c="#dfe8ee" /><F d="M62 92L96 134L104 284H86Z" c="#93a8b6" /><L d="M72 128L84 276" c="#fff" w={3} /><P d="M40 278L128 268L132 284L44 296Z" c="#ffc24a" /><Dot x={86} y={282} r={9} c="#d8392f" /><L d="M88 318L92 356" w={14} /><L d="M88 318L92 354" c="#7a4a28" w={8} /><Dot x={93} y={362} r={9} c="#ffc24a" /></>,
  },
  /* The archer: calm, far away, never misses. */
  cra: {
    iris: "#5f8f35", mood: "calm", ears: "pointed", hair: { m: "short", f: "parted" }, hairBack: { m: "tail", f: "braids" },
    sleeve: (c) => c.main, glove: (c) => c.trim, boots: (c) => c.trim, cuff: (c) => c.legs,
    back: (c) => <><g transform="rotate(28 270 180)">{[256, 270, 284].map((x) => <g key={x}><L d={`M${x} 180V104`} w={7} /><L d={`M${x} 180V104`} c="#e9d3a4" w={3.5} /><P d={`M${x} 120L${x - 9} 108V86L${x} 96L${x + 9} 86V108Z`} c={x === 270 ? "#fff3d6" : c.legs} /></g>)}<P d="M246 150H294L290 282H250Z" c={c.trim} /><L d="M248 166H292M250 262H290" c="#ffd98a" w={5} /></g></>,
    torso: (c) => <><F d={S.ALL} c={c.main} /><F d={S.NECK} c={c.skin} /><F d="M130 246C170 236 230 236 270 246V320H130Z" c={shift(c.main, -0.25)} /><L d="M182 186L200 216L218 186" c={c.legs} w={5} /><L d="M192 226L208 236M208 226L192 236M192 242L208 252M208 242L192 252" c="#fff3d6" w={3} /><L d="M150 200L240 296" w={13} /><L d="M150 200L240 296" c={c.trim} w={8} /></>,
    skirt: (c) => <><P d={c.f ? S.SKIRT : S.COAT} c={c.main} /><L d={c.f ? "M138 350C176 364 224 364 262 350" : "M136 394L166 386M264 394L234 386"} c={c.legs} w={5} /></>,
    belt: (c) => buckle(c.trim, c.legs),
    over: (c) => <><P d="M158 184C132 190 114 206 108 236C134 226 160 232 184 246L206 212L234 214C240 202 242 192 242 184C228 200 172 200 158 184Z" c={shift(c.main, 0.12)} /><P d="M196 206L212 204L216 220L200 224Z" c="#ffd98a" /></>,
    headgear: (c) => <><P d="M156 110C178 98 220 98 242 110L240 120C218 108 180 108 158 120Z" c={c.trim} /><P d="M236 112C246 90 264 74 288 68C284 94 266 112 242 122Z" c={c.legs} /><L d="M242 114C254 98 268 84 280 76" c="#fff3d6" w={2.5} /></>,
    sign: (c) => <><L d="M112 156L104 440" c="#f4ecd8" w={2.6} /><path d="M112 156C70 180 62 236 84 300C64 366 66 418 104 440" stroke={INK} strokeWidth={15} /><path d="M112 156C70 180 62 236 84 300C64 366 66 418 104 440" stroke={c.legs} strokeWidth={9} /><path d="M108 160C74 184 68 230 82 280" stroke="#fff3d6" strokeWidth={2.5} /><P d="M118 158L100 150L110 142ZM112 440L94 448L104 454Z" c="#ffd98a" /></>,
  },
  /* The gardener of voodoo dolls: leaves for hair, roots for boots. */
  sadida: {
    iris: "#5c8f1a", mood: "happy", build: "strong", hair: null, hairBack: null,
    glove: () => "#6f8f2a", boots: (c) => shift(c.skin, -0.12), cuff: () => "#7fa32a",
    back: (c) => <>{["M200 70C150 40 110 60 96 110C130 116 160 110 184 96Z", "M200 70C250 40 290 60 304 110C270 116 240 110 216 96Z", "M170 100C126 104 98 138 100 190C134 180 160 156 172 128Z", "M230 100C274 104 302 138 300 190C266 180 240 156 228 128Z", ...(c.f ? ["M172 130C136 156 122 200 136 252C164 232 178 196 182 160Z", "M228 130C264 156 278 200 264 252C236 232 222 196 218 160Z"] : [])].map((d, i) => <P key={d} d={d} c={i % 2 ? shift(c.hair, -0.12) : c.hair} />)}<L d="M190 80C160 72 126 80 104 104M210 80C240 72 274 80 296 104M166 112C138 128 116 154 106 180M234 112C262 128 284 154 294 180" c={shift(c.hair, 0.4)} w={3} /></>,
    torso: (c) => c.f ? <><F d="M130 212C160 206 176 224 200 224C224 224 240 206 270 212V258C230 246 170 246 130 258Z" c="#7fa32a" /><L d="M160 218C168 232 170 240 168 250M200 226V246M240 218C232 232 230 240 232 250" c="#c5dd6a" w={3} /></> : <><L d="M152 228C168 242 188 242 199 234C210 242 232 242 248 228M200 236V296M182 262C190 266 194 266 198 262M202 262C208 266 212 266 218 262" c={shift(c.skin, -0.3)} w={4} /><L d="M146 196C176 220 214 256 246 300" c="#5b7a1e" w={8} />{[[168, 214], [194, 238], [222, 268]].map(([x, y]) => <P key={x} d={`M${x} ${y}C${x + 4} ${y - 18} ${x + 18} ${y - 22} ${x + 26} ${y - 18}C${x + 22} ${y - 4} ${x + 12} ${y + 4} ${x} ${y}Z`} c="#9cc13a" />)}</>,
    skirt: (c) => <><P d={S.PETALS} c="#7fa32a" /><P d="M172 300C172 330 180 352 200 372C220 352 228 330 228 300Z" c={c.main} /><L d="M200 306V360M186 316L200 330L214 316M188 334L200 346L212 334" c={c.trim} w={3} /></>,
    belt: (c) => <><P d="M160 291C184 301 216 301 240 291L243 307C216 318 184 318 157 307Z" c={c.trim} /><L d="M168 296L174 312M184 300L188 316M216 300L212 316M232 296L226 312" c={shift(c.trim, 0.4)} w={3} /><Dot x={200} y={307} r={9} c="#ff8fb0" /></>,
    over: () => <>{["M158 192C136 176 108 184 96 210C116 224 142 222 162 208Z", "M242 192C264 176 292 184 304 210C284 224 258 222 238 208Z"].map((d) => <P key={d} d={d} c="#9cc13a" />)}<L d="M154 200C136 196 118 200 104 208M246 200C264 196 282 200 296 208" c="#dff08c" w={3} /></>,
    marks: (c) => <L d="M170 156L184 160M230 156L214 160" c={c.main} w={4} />,
    headKeep: (c) => <><P d="M156 138C142 104 158 66 200 62C242 66 256 104 242 138C238 120 230 110 220 106L208 120L198 104L186 120L176 106C166 112 160 122 156 138Z" c={c.hair} /><L d="M200 68V100M178 78L186 104M222 78L212 104" c={shift(c.hair, 0.4)} w={3} /></>,
    headgear: () => <>{[0, 72, 144, 216, 288].map((r) => <path key={r} d="M232 88C222 78 224 66 232 62C240 66 242 78 232 88Z" fill="#ff8fb0" stroke={INK} strokeWidth={2.6} transform={`rotate(${r} 232 88)`} />)}<Dot x={232} y={88} r={7} c="#ffd257" /></>,
    sign: (c) => <><Glow x={80} y={232} r={50} c="#c5dd6a" /><P d="M70 184C56 166 40 166 32 178C44 190 58 194 72 194ZM86 184C98 162 116 160 126 172C114 188 100 194 86 194Z" c={c.hair} /><P d="M78 186C100 186 110 202 106 218C102 230 94 234 92 236C106 238 116 248 118 258L104 262C102 278 98 288 94 298H66C62 288 58 278 56 262L42 258C44 248 54 238 66 236C58 232 50 226 50 214C50 198 60 186 78 186Z" c={c.main} /><L d="M60 208L70 218M70 208L60 218" w={3.4} /><Dot x={92} y={213} r={5.5} c={INK} /><L d="M70 226H88M74 223V229M80 223V229M86 223V229" w={2.2} /><L d="M80 244V288" c={c.trim} w={2.5} /></>,
  },
  /* The one who turns wounds into strength. */
  sacrieur: {
    iris: "#a62236", mood: "bold", build: "strong", hair: { m: "spiky", f: "swept" }, hairBack: { m: "mane", f: "tail" },
    boots: (c) => c.detail, cuff: (c) => c.trim,
    arms: (c) => <><F d="M112 206C126 214 136 230 134 250C124 238 112 236 98 246C108 232 114 220 112 206Z" c={c.trim} /><F d="M60 262L118 284V330H50ZM346 254L278 272L274 320H350Z" c="#e9dcc0" /><F d="M74 262L114 282L108 296L68 276Z" c={c.trim} o={0.9} /><L d="M60 282L112 304M282 282L330 270M284 294L332 282" c="#a8936c" w={2.6} /></>,
    legs: (c) => <L d={c.f ? "M150 366L180 370M147 380L176 384M232 372L252 368M230 386L256 380" : "M143 366L180 372M140 380L176 386M224 372L260 366M228 386L262 380"} c={shift(c.legs, 0.35)} w={5} o={0.8} />,
    torso: (c) => c.f ? <><F d="M130 214C170 204 180 200 186 184H216C222 200 232 206 270 214V276C222 266 178 266 130 276Z" c={c.trim} /><L d="M142 230C184 222 218 236 258 226M142 248C184 240 218 254 258 244" c={shift(c.trim, 0.3)} w={3} /></> : <><L d="M150 230C166 244 188 244 199 234C210 244 234 244 250 230M200 246V298M180 264C188 268 192 268 198 264M202 264C208 268 212 268 220 264M184 282C190 286 194 286 198 282M202 282C208 286 211 286 216 282" c={shift(c.skin, -0.26)} w={3.6} /><F d="M200 200C208 214 214 222 214 232C214 241 208 246 200 246C192 246 186 241 186 232C186 222 192 214 200 200ZM180 226C166 220 154 212 140 212C150 222 154 236 152 250C160 238 170 230 180 226ZM220 226C234 220 246 212 260 212C250 222 246 236 248 250C240 238 230 230 220 226ZM184 252C176 258 172 268 174 282C178 272 184 264 192 258ZM216 252C224 258 228 268 226 282C222 272 216 264 208 258Z" c={c.trim} /><F d="M200 214C204 222 207 227 207 232C207 237 204 239 200 239C196 239 193 237 193 232C193 227 196 222 200 214Z" c={c.skin} /></>,
    skirt: (c) => <><P d={S.TORN} c={c.main} /><P d="M184 298H216L222 352L212 382L198 354L184 378L178 352Z" c={c.trim} /><F d="M200 318C206 328 210 334 210 341C210 347 206 351 200 351C194 351 190 347 190 341C190 334 194 328 200 318Z" c={c.detail} /></>,
    belt: (c) => <><P d="M160 291C184 301 216 301 240 291L243 309C216 320 184 320 157 309Z" c={c.detail} /><L d="M162 296C184 304 216 304 238 296" c={shift(c.detail, 0.5)} w={2.6} /><P d="M187 297L200 290L213 297L215 315L200 323L185 315Z" c={c.trim} /><P d="M193 301L200 297L207 301V311L200 315L193 311Z" c={c.detail} /></>,
    over: (c) => <><P d={S.PAD_R} c={c.trim} /><L d="M248 200C264 192 282 200 290 220" c={c.detail} w={4} /><P d="M272 186L292 162L294 200Z" c="#efe3c8" /></>,
    marks: (c) => <F d={c.f ? "M174 148L182 168L184 149Z" : "M170 146L178 172L183 148ZM220 148L222 170L228 146Z"} c={c.trim} />,
    sign: (c) => <><Glow x={76} y={222} r={54} c="#ff5a4a" /><P d="M78 164C92 192 112 212 112 236C112 258 96 272 78 272C60 272 44 258 44 236C44 212 64 192 78 164Z" c={shift(c.trim, 0.1)} /><F d="M58 226C62 216 68 208 74 200C74 214 66 222 66 238C66 246 70 252 74 256C62 254 54 242 58 226Z" c="#ff9a86" /><P d="M34 196C38 204 42 208 42 214C42 220 38 223 34 223C30 223 26 220 26 214C26 208 30 204 34 196ZM122 180C125 187 129 191 129 196C129 201 126 204 122 204C118 204 115 201 115 196C115 191 119 187 122 180Z" c={shift(c.trim, 0.1)} /></>,
  },
  /* The brewer: a keg on the back, a gourd in the hand, a good mood. */
  pandawa: {
    iris: "#7a4a1e", face: "panda", mood: "happy", build: "stout", hair: { m: null, f: "bob" }, hairBack: { m: null, f: "puff" },
    sleeve: (c) => c.main, glove: () => "#332d30", boots: () => "#332d30", cuff: (c) => c.main,
    back: () => <><P d="M236 158C286 146 338 158 346 170C356 212 356 262 346 298C330 312 280 318 236 308Z" c="#b57a42" /><L d="M262 156C270 206 270 260 262 312M294 154C304 206 304 260 294 314M326 160C334 206 334 260 326 306" c="#7d4e26" w={3} /><L d="M240 184C280 174 330 180 350 190M240 286C280 296 330 290 350 280" w={13} /><L d="M240 184C280 174 330 180 350 190M240 286C280 296 330 290 350 280" c="#9aa7ad" w={8} /></>,
    torso: (c) => <><F d={S.ALL} c={c.f ? c.main : shift(c.skin, 0.25)} /><F d="M130 180H184L214 318H130ZM270 180H216L200 250L214 318H270Z" c={c.main} /><L d="M184 180L214 318M216 180L200 246" c={c.detail} w={6} /><L d="M152 186L250 288" w={13} /><L d="M152 186L250 288" c="#7d4e26" w={8} /></>,
    skirt: (c) => <><P d={S.SKIRT} c={c.main} /><P d="M178 300H222L226 366H174Z" c={c.detail} /><circle cx={200} cy={336} r={14} fill={c.main} stroke={INK} /></>,
    belt: (c) => <><P d="M146 284C184 298 216 298 254 284L256 308C216 322 184 322 144 308Z" c={c.detail} /><P d="M190 294H212L220 344L206 336L196 348Z" c={shift(c.detail, -0.2)} /></>,
    headKeep: (c) => <><P d="M160 106C182 96 216 96 238 106L237 118C214 108 184 108 161 118Z" c={c.main} /><circle cx={199} cy={106} r={9} fill={c.detail} stroke={INK} />{!c.f && <P d="M234 108C254 104 268 112 276 128C260 128 246 124 236 118Z" c={c.main} />}</>,
    sign: () => <><P d="M80 176C94 176 102 188 98 202C112 210 120 226 116 246C112 268 94 278 78 278C60 278 44 266 42 246C40 226 48 210 62 202C58 188 66 176 80 176Z" c="#d99a45" /><F d="M98 202C112 210 120 226 116 246C112 268 94 278 82 278C100 262 104 232 90 206Z" c="#9b6424" /><L d="M58 204C70 212 90 212 102 204" c="#a32638" w={7} /><P d="M72 162H90V178H72Z" c="#7d4e26" /><path d="M58 226C54 236 54 246 58 254" stroke="#ffe3a8" strokeWidth={5} />{[[116, 172, 8], [130, 152, 5], [106, 146, 5]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff3c4" stroke={INK} strokeWidth={2.4} />)}</>,
  },
  /* The outlaw: a bandana, a long coat, a lit fuse. */
  roublard: {
    iris: "#1f9c94", mood: "sly", hair: { m: "swept", f: "parted" }, hairBack: { m: null, f: "tail" },
    sleeve: (c) => c.main, glove: (c) => c.detail, boots: (c) => c.detail, cuff: (c) => c.trim,
    torso: (c) => <><F d={S.ALL} c={shift(c.legs, 0.2)} /><F d={S.VEST} c={c.main} /><L d="M176 180L190 318M224 180L210 318" c={c.trim} w={5} /><L d="M148 196L248 292" w={15} /><L d="M148 196L248 292" c={c.detail} w={10} />{[166, 186, 206, 226].map((x) => <Dot key={x} x={x} y={x * 0.96 + 54} r={6} c={c.trim} />)}</>,
    skirt: (c) => <><P d={S.COAT} c={c.main} /><L d="M130 396C144 400 158 396 168 388M270 396C256 400 242 396 232 388" c={c.trim} w={5} /></>,
    belt: (c) => <>{buckle(c.detail, c.trim)}<Dot x={236} y={326} r={13} c="#3a3d46" /><Dot x={232} y={322} r={3.5} c="#cdd4de" ink={false} /></>,
    over: (c) => <><P d={S.COLLAR} c={c.main} /><P d={S.SCARF} c={c.trim} /></>,
    headKeep: (c) => <><P d="M164 150C178 144 190 146 199 150C208 146 222 144 234 150C232 172 218 188 199 194C180 188 166 172 164 150Z" c={c.trim} /><L d="M176 160L186 166M222 160L212 166M190 178L199 182L208 178" c={shift(c.trim, -0.3)} w={3} /></>,
    headgear: (c) => <><P d={S.CAP} c={c.main} /><P d="M138 116C160 94 240 94 262 116C240 112 160 112 138 116Z" c={shift(c.main, 0.15)} /><L d="M158 102C180 94 218 94 240 102" c={c.trim} w={6} /></>,
    sign: () => <><Glow x={104} y={156} r={40} c="#ffb13d" /><path d="M84 204C84 184 92 178 102 160" stroke={INK} strokeWidth={8} /><path d="M84 204C84 184 92 178 102 160" stroke="#e9d3a4" strokeWidth={4} /><circle cx={78} cy={242} r={39} fill="#3a3d46" stroke={INK} strokeWidth={3.2} /><P d="M68 200H92V212H68Z" c="#7b8392" /><path d="M52 232C54 220 62 214 72 212" stroke="#cdd4de" strokeWidth={6} /><L d="M66 240L74 248M74 240L66 248M84 240L92 248M92 240L84 248M70 262C76 258 84 258 90 262" c="#ffb13d" w={3.6} />{star(104, 154, 20, "#ffd257")}{star(104, 154, 10, "#fff")}</>,
  },
  /* The masked dancer: one face for each mood. */
  zobal: {
    iris: "#a1213a", mood: "sly", hair: { m: "swept", f: "bob" }, hairBack: { m: "mane", f: "long" },
    sleeve: (c) => c.legs, glove: (c) => c.main, boots: (c) => c.main, cuff: (c) => c.detail,
    torso: (c) => <><F d={S.ALL} c={c.trim} /><F d="M120 190L160 230L120 270ZM160 230L200 190L240 230L200 270ZM280 190L240 230L280 270ZM160 310L200 270L240 310L200 350ZM120 270L160 230L200 270L160 310Z" c={shift(c.trim, 0.25)} o={0.55} /><F d={S.NECK} c={c.legs} /><L d="M200 216V300" c={c.detail} w={4} /></>,
    skirt: (c) => <><P d={c.f ? S.PETALS : S.TORN} c={c.trim} /><P d="M184 300L200 356L216 300Z" c={c.hair} /><L d="M160 312L150 340M240 312L250 340" c={c.detail} w={4} /></>,
    belt: (c) => <><P d="M160 291C184 301 216 301 240 291L243 307C216 318 184 318 157 307Z" c={c.hair} /><Dot x={176} y={310} r={6} c={c.detail} /><Dot x={200} y={314} r={6} c={c.detail} /><Dot x={224} y={310} r={6} c={c.detail} /></>,
    over: (c) => <>{["M200 206L170 188L142 192L120 214L132 236L150 222L160 246L178 226L200 248Z", "M200 206L230 188L258 192L280 214L268 236L250 222L240 246L222 226L200 248Z"].map((d, i) => <P key={d} d={d} c={i ? c.hair : c.detail} />)}<Dot x={132} y={238} r={6} c="#ffd257" /><Dot x={160} y={248} r={6} c="#ffd257" /><Dot x={200} y={250} r={6} c="#ffd257" /><Dot x={240} y={248} r={6} c="#ffd257" /><Dot x={268} y={238} r={6} c="#ffd257" /></>,
    headKeep: (c) => <><F d="M199 122C182 112 166 114 160 124C162 146 176 156 192 150L199 146Z" c="#fbf3e2" /><path d="M199 146L192 150C176 156 162 146 160 124C166 114 182 112 199 122Z" stroke={INK} strokeWidth={3} /><F d="M170 134C176 126 188 128 193 137C188 144 176 145 170 134Z" c={INK} /><Dot x={182} y={136} r={4} c="#ffd257" ink={false} /><F d="M178 148L182 162L186 149Z" c={c.hair} /></>,
    sign: (c) => <><Glow x={76} y={218} r={58} c="#ffd98a" /><P d="M36 188C50 170 104 170 118 188C122 226 108 262 78 278C46 262 32 226 36 188Z" c="#fbf3e2" /><F d="M78 176C98 174 112 180 118 188C122 226 108 262 78 278Z" c={c.trim} /><path d="M36 188C50 170 104 170 118 188C122 226 108 262 78 278C46 262 32 226 36 188Z" stroke={INK} strokeWidth={3.2} /><F d="M46 208C54 198 66 200 70 212C62 218 50 218 46 208ZM86 212C90 200 102 198 110 208C106 218 94 218 86 212Z" c={INK} /><L d="M54 238C64 254 92 254 102 238C90 244 66 244 54 238Z" w={4} /><F d="M58 220L62 236L66 220Z" c={c.hair} /><P d="M36 188C24 172 28 152 44 144C46 160 54 170 64 174ZM118 188C130 172 126 152 110 144C108 160 100 170 90 174Z" c={c.hair} /></>,
  },
  /* The deep-sea engineer: copper, steam and a small turret. */
  steamer: {
    iris: "#3f7f86", mood: "calm", hair: { m: "short", f: "bob" }, build: "strong", hairBack: { m: null, f: "puff" },
    sleeve: (c) => c.legs, glove: (c) => c.main, boots: (c) => c.main, cuff: (c) => c.trim,
    back: (c) => <>{[250, 294].map((x) => <g key={x}><P d={`M${x} 158C${x} 136 ${x + 38} 136 ${x + 38} 158V288C${x + 38} 304 ${x} 304 ${x} 288Z`} c={c.trim} /><L d={`M${x + 9} 160V282`} c={shift(c.trim, 0.45)} w={5} /><L d={`M${x} 178H${x + 38}M${x} 268H${x + 38}`} c={shift(c.trim, -0.4)} w={4} /></g>)}<P d="M264 140V108H278V140Z" c="#7b8392" /><circle cx={278} cy={88} r={15} fill="#f2f6f5" opacity={0.85} /><circle cx={300} cy={68} r={20} fill="#f2f6f5" opacity={0.6} /><circle cx={326} cy={50} r={14} fill="#f2f6f5" opacity={0.4} /></>,
    torso: (c) => <><F d={S.ALL} c={c.legs} /><P d="M150 196C184 208 216 208 250 196L244 268C216 280 184 280 156 268Z" c={c.trim} /><circle cx={200} cy={238} r={24} fill="#f3ead0" stroke={INK} strokeWidth={3.2} /><circle cx={200} cy={238} r={19} fill="none" stroke={c.detail} strokeWidth={4} /><L d="M200 238L212 226" c="#c8342b" w={4} /><Dot x={200} y={238} r={3.5} c={INK} />{[[164, 210], [236, 210], [168, 262], [232, 262]].map(([x, y]) => <Dot key={`${x}${y}`} x={x} y={y} r={4} c="#ffd98a" />)}</>,
    skirt: (c) => <><P d={c.f ? S.SKIRT : S.COAT} c={c.main} /><L d={c.f ? "M138 350C176 364 224 364 262 350" : "M130 394L168 386M270 394L232 386"} c={c.trim} w={6} /></>,
    belt: (c) => <>{buckle(c.main, c.trim)}<P d="M224 302L238 300L246 350L234 352Z" c="#9aa7ad" /></>,
    over: (c) => <><P d="M150 196C156 176 244 176 250 196C240 214 160 214 150 196Z" c={c.trim} /><L d="M158 192C180 184 220 184 242 192" c={shift(c.trim, 0.45)} w={4} /><path d="M246 204C290 190 300 156 288 142" stroke={INK} strokeWidth={13} /><path d="M246 204C290 190 300 156 288 142" stroke="#5f6a70" strokeWidth={8} /></>,
    headgear: (c) => <><P d="M156 108C180 96 218 96 242 108L240 120C218 110 180 110 158 120Z" c={c.main} />{[180, 218].map((x) => <g key={x}><circle cx={x} cy={102} r={17} fill={c.trim} stroke={INK} strokeWidth={3.2} /><circle cx={x} cy={102} r={11} fill="#8fd8e0" stroke={INK} strokeWidth={2.4} /><path d={`M${x - 6} 102C${x - 5} 97 ${x - 2} 95 ${x + 2} 95`} stroke="#fff" strokeWidth={3} /></g>)}</>,
    sign: (c) => <><L d="M58 268L46 292M78 270V294M98 268L112 290" w={10} /><L d="M58 268L46 292M78 270V294M98 268L112 290" c="#9aa7ad" w={5} /><P d="M38 216C38 188 56 176 78 176C100 176 118 188 118 216V256C118 270 38 270 38 256Z" c={c.trim} /><circle cx={78} cy={222} r={22} fill="#8fd8e0" stroke={INK} strokeWidth={3.2} /><circle cx={78} cy={222} r={10} fill={INK} /><Dot x={73} y={216} r={4} c="#fff" ink={false} /><P d="M72 176V152H84V176Z" c="#7b8392" /><Dot x={78} y={148} r={8} c="#ff6b57" /><L d="M48 208C50 196 58 190 66 188" c={shift(c.trim, 0.5)} w={4} /><P d="M38 230L14 222V246L38 248Z" c="#7b8392" /></>,
  },
  /* The portal walker: half here, half elsewhere. */
  eliotrope: {
    iris: "#3fd0ff", glow: true, mood: "calm", hair: { m: "swept", f: "parted" }, hairBack: { m: null, f: "long" },
    glove: (c) => c.detail, boots: (c) => c.main, cuff: (c) => c.detail,
    torso: (c) => <><F d={S.ALL} c={c.trim} /><F d="M130 180H188L210 250L188 318H130ZM270 180H226L236 250L222 318H270Z" c={c.main} /><L d="M188 180L210 250L188 318M226 180L236 250L222 318" c={c.detail} w={5} /></>,
    skirt: (c) => <><P d={c.f ? S.ROBE : S.COAT} c={c.main} /><P d="M178 300H222L226 372L200 386L174 372Z" c={c.trim} /><circle cx={200} cy={340} r={13} stroke={c.detail} strokeWidth={5} /></>,
    belt: (c) => <><P d="M160 291C184 301 216 301 240 291L243 307C216 318 184 318 157 307Z" c={c.detail} /><circle cx={200} cy={308} r={11} fill="#bff0ff" stroke={INK} /></>,
    over: (c) => <><P d={S.SCARF} c={c.detail} /><P d="M172 210C150 236 138 270 142 306L160 296C160 268 170 240 190 220Z" c={shift(c.detail, 0.12)} /></>,
    marks: () => <L d="M182 150V166M216 150V166" c="#3fd0ff" w={3.6} />,
    headgear: (c) => <><P d={S.HOOD} c={c.main} /><P d="M164 74C142 66 132 46 136 26C156 32 176 46 184 62ZM234 74C256 66 266 46 262 26C242 32 222 46 214 62Z" c={c.main} /><F d="M166 66C154 60 146 50 144 38C156 44 168 52 174 62ZM232 66C244 60 252 50 254 38C242 44 230 52 224 62Z" c={c.trim} /><L d="M172 184C156 150 160 104 198 98C238 104 242 150 226 184" c={c.detail} w={5} /></>,
    sign: () => <><Glow x={74} y={216} r={66} c="#3fd0ff" /><ellipse cx={74} cy={214} rx={42} ry={60} fill="#0e3a63" stroke={INK} strokeWidth={3.2} /><ellipse cx={74} cy={214} rx={37} ry={55} fill="#1e7fc4" stroke="#8fe9ff" strokeWidth={6} /><path d="M74 176C98 180 100 218 82 232C66 242 52 226 60 212C66 202 80 206 78 216" stroke="#d9f8ff" strokeWidth={5} />{star(30, 160, 11, "#d9f8ff")}{star(120, 176, 9, "#d9f8ff")}{star(116, 262, 8, "#8fe9ff")}</>,
  },
  /* The rune scholar: four elements orbit an open book. */
  huppermage: {
    iris: "#1f9aa0", mood: "calm", hair: { m: "crest", f: "swept" }, hairBack: { m: null, f: "tail" }, ears: "pointed",
    sleeve: (c) => c.detail, glove: (c) => c.main, boots: (c) => c.main, cuff: (c) => c.legs,
    torso: (c) => <><F d={S.ALL} c={c.detail} /><F d="M130 180H170L200 236L230 180H270V320H238L200 268L162 320H130Z" c={c.main} /><L d="M170 180L200 236L230 180" c={c.legs} w={6} /><P d="M200 238L211 252L200 268L189 252Z" c={c.legs} /></>,
    skirt: (c) => <><P d={S.ROBE} c={c.detail} /><P d={S.COAT} c={c.main} /><L d="M174 392L190 312M226 392L210 312" c={c.legs} w={5} />{star(200, 344, 14, c.main)}</>,
    belt: (c) => buckle(c.main, c.legs),
    over: (c) => <><P d={S.COLLAR} c={c.main} /><L d="M160 164C172 182 188 194 200 200C212 194 228 182 240 164" c={c.legs} w={5} /></>,
    marks: (c) => <F d="M199 98L206 110L199 122L192 110Z" c={c.main} />,
    headgear: (c) => <><P d="M158 114C180 102 218 102 240 114L238 122C216 112 182 112 160 122Z" c={c.legs} /></>,
    sign: (c) => <><Glow x={76} y={196} r={66} c="#a8f3ef" /><ellipse cx={76} cy={196} rx={52} ry={48} stroke="#d6fffb" strokeWidth={3} strokeDasharray="7 8" />{[[76, 146, "#ff7a3d"], [128, 196, "#7fd45a"], [76, 244, "#d0a05a"], [24, 196, "#4fb4ff"]].map(([x, y, k]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r={14} fill={String(k)} stroke={INK} strokeWidth={3.2} /><circle cx={Number(x) - 4} cy={Number(y) - 5} r={4} fill="#fff" opacity={0.8} /></g>)}<P d="M76 184C62 174 48 176 40 182V218C50 212 64 212 76 222C88 212 102 212 112 218V182C104 176 90 174 76 184Z" c="#fff8e6" /><L d="M76 184V222M50 190L66 194M50 200L66 204M86 194L102 190M86 204L102 200" c={c.main} w={2.6} /></>,
  },
  /* The tracker: a hound that never lets go. */
  ouginak: {
    iris: "#e0951a", face: "dog", mood: "bold", build: "strong", hair: { m: "spiky", f: "swept" }, hairBack: { m: "mane", f: "tail" },
    glove: (c) => c.main, boots: (c) => c.main, cuff: (c) => c.detail,
    back: (c) => <P d="M232 322C268 336 308 318 326 274C338 312 318 360 276 366C254 368 238 352 232 322Z" c={c.skin} />,
    torso: (c) => <><F d="M174 190C186 230 186 280 180 318H222C214 280 214 230 226 190Z" c={shift(c.skin, 0.35)} /><F d={S.VEST} c={c.trim} />{c.f && <F d="M130 218C170 234 230 234 270 218V256C230 246 170 246 130 256Z" c={c.main} />}<L d="M176 180L190 318M224 180L210 318" c={c.detail} w={5} /><L d="M148 200L246 296" w={13} /><L d="M148 200L246 296" c={c.main} w={8} /></>,
    skirt: (c) => <><P d={S.TORN} c={c.trim} /><L d="M168 312L162 340M232 312L238 340" c={c.detail} w={4} /></>,
    belt: (c) => buckle(c.main, c.legs),
    over: (c) => <><P d="M152 194C136 188 112 196 106 216L98 212L104 234L122 228L120 244L142 230L164 226Z" c={shift(c.skin, -0.25)} /><P d="M168 186C184 198 216 198 232 186L236 202C216 214 184 214 164 202Z" c={c.main} />{[178, 222].map((x) => <P key={x} d={`M${x - 6} 200L${x} 214L${x + 6} 200Z`} c="#efe3c8" />)}<circle cx={200} cy={220} r={13} fill={c.legs} stroke={INK} /><F d="M194 220C194 215 206 215 206 220C206 225 194 225 194 220Z" c={c.main} /></>,
    sign: () => <><Glow x={76} y={206} r={48} c="#ffd98a" /><g transform="rotate(-14 84 300)"><L d="M80 304V194" w={25} /><L d="M80 304V194" c="#f6ecd2" w={18} /><P d="M70 196C52 196 44 178 54 166C62 156 76 160 80 170C84 160 98 156 106 166C116 178 108 196 90 196Z" c="#f6ecd2" /><F d="M86 200H89V300H84Z" c="#c4b48c" /><L d="M58 174C60 170 64 168 68 170" c="#fff" w={4} /></g></>,
  },
  /* The lancer: plate, plume, and a long reach. */
  forgelance: {
    iris: "#7b4a2a", mood: "bold", build: "strong", hair: { m: "short", f: "parted" }, hairBack: { m: null, f: "braids" },
    sleeve: (c) => c.detail, glove: (c) => c.detail, boots: (c) => c.detail, cuff: (c) => c.trim,
    torso: (c) => <><F d={S.ALL} c={c.main} /><P d="M146 192C176 206 224 206 254 192L246 256C230 276 216 284 200 288C184 284 170 276 154 256Z" c={c.detail} /><F d="M200 202C222 202 240 198 254 192L246 256C230 276 216 284 200 288Z" c={shift(c.detail, -0.22)} /><L d="M200 204V286M160 236C184 246 216 246 240 236" c={shift(c.detail, 0.5)} w={3} /><P d="M200 218L210 234L200 256L190 234Z" c="#e2703a" /></>,
    skirt: (c) => <><P d={c.f ? S.SKIRT : S.COAT} c={c.main} />{["M160 302L188 308L182 350L148 344Z", "M240 302L212 308L218 350L252 344Z"].map((d) => <P key={d} d={d} c={c.detail} />)}<P d="M186 304H214L218 380L200 394L182 380Z" c={c.trim} /><F d="M200 324L208 344L200 366L192 344Z" c="#e2703a" /></>,
    belt: (c) => buckle(c.legs, c.trim),
    over: (c) => <>{pads(c, c.detail, c.trim)}<P d={S.SCARF} c="#e2703a" /></>,
    legs: (c) => <P d="M146 352L182 358L178 384L142 380ZM222 358L256 352L262 380L228 384Z" c={c.detail} />,
    headgear: (c) => <><P d="M200 60C206 32 236 20 270 34C262 42 262 50 272 60C254 58 240 66 230 82Z" c="#e2703a" /><P d="M154 126C146 82 168 58 200 58C232 58 252 82 244 126L230 118L226 104C210 98 188 98 172 104L168 118Z" c={c.detail} /><L d="M200 60V98" c={shift(c.detail, 0.5)} w={6} /><L d="M168 104C188 96 212 96 230 104" c={c.trim} w={6} /></>,
    sign: (c) => <>{stick("#8a5a34", 128, 440)}<P d="M76 40L98 96L82 136H70L54 100Z" c="#dfe8ee" /><F d="M76 40L98 96L82 136H77Z" c="#93a8b6" /><P d="M60 132H94L90 146H64Z" c={c.trim} /><P d="M90 148C112 150 124 164 126 184C112 178 102 178 92 184Z" c="#e2703a" /></>,
  },
  /* The singer: a bell flower on the head, sound that hits like a wave. */
  bellaphone: {
    iris: "#0f9e74", mood: "happy", hair: { m: "curls", f: "parted" }, hairBack: { m: null, f: "twin" }, ears: "pointed",
    glove: (c) => c.trim, boots: (c) => c.main, cuff: (c) => c.detail, sleeve: (c) => c.detail,
    torso: (c) => <><F d={S.ALL} c={c.main} /><F d={S.NECK_WIDE} c={c.skin} /><F d="M184 196H216L222 318H178Z" c={c.detail} /><L d="M184 208L178 318M216 208L222 318" c={shift(c.main, -0.35)} w={4} />{[230, 252, 274].map((y) => <Dot key={y} x={200} y={y} r={5} c={c.hair} />)}</>,
    skirt: (c) => <><P d={c.f ? S.PETALS : S.SKIRT} c={c.trim} /><L d={c.f ? "M168 312C158 330 152 348 152 366M196 316V374M226 314C234 334 238 354 234 372" : "M138 346C176 360 224 360 262 346"} c={c.detail} w={4} /></>,
    belt: (c) => <><P d="M160 291C184 301 216 301 240 291L243 307C216 318 184 318 157 307Z" c={c.hair} />{[176, 200, 224].map((x) => <P key={x} d={`M${x - 8} 324C${x - 8} 312 ${x - 4} 308 ${x} 308C${x + 4} 308 ${x + 8} 312 ${x + 8} 324Z`} c="#ffd257" />)}</>,
    over: (c) => <P d="M160 190C132 184 106 200 100 232L116 224L122 240L138 226L150 240L166 222L200 214L234 222L250 240L262 226L278 240L284 224L300 232C294 200 268 184 240 190C226 204 174 204 160 190Z" c={c.trim} />,
    marks: (c) => <><Dot x={174} y={154} r={3} c={c.hair} ink={false} /><Dot x={181} y={158} r={3} c={c.hair} ink={false} /><Dot x={225} y={154} r={3} c={c.hair} ink={false} /><Dot x={218} y={158} r={3} c={c.hair} ink={false} /></>,
    headgear: (c) => <><P d="M156 112C160 76 176 58 200 52C224 58 240 76 244 112L232 102L222 114L211 102L200 114L189 102L178 114L168 102Z" c={c.trim} /><L d="M200 56V98M178 72L174 100M222 72L226 100" c={shift(c.trim, 0.5)} w={3} /><path d="M200 52C200 36 210 28 222 30" stroke={INK} strokeWidth={9} /><path d="M200 52C200 36 210 28 222 30" stroke={c.hair} strokeWidth={4.5} /></>,
    sign: (c) => <><path d="M46 236C28 212 28 176 46 152M28 250C2 214 2 172 28 138" stroke={c.hair} strokeWidth={6} opacity={0.75} /><path d="M112 150C130 176 130 212 112 236" stroke={c.hair} strokeWidth={6} opacity={0.75} /><P d="M80 154C98 154 104 172 104 194C104 214 110 224 120 234H40C50 224 56 214 56 194C56 172 62 154 80 154Z" c="#ffd257" /><F d="M80 154C98 154 104 172 104 194C104 214 110 224 120 234H92C96 204 94 172 80 154Z" c="#c98a1e" /><L d="M50 222H110" c="#fff3b8" w={3} /><Dot x={80} y={242} r={9} c="#c98a1e" /><Dot x={80} y={148} r={8} c="#ffd257" /><L d="M82 252V290" w={13} /><L d="M82 252V290" c={c.main} w={7} /></>,
  },
};

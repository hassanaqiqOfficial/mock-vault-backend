// Minimal ambient declarations to allow the project to compile without installed @types

declare var process: any;
declare var __dirname: string;

declare module 'dotenv' {
	const dotenv: { config: () => { parsed?: Record<string, string> } };
	export default dotenv;
}

declare module 'better-sqlite3' {
	const anyExport: any;
	export default anyExport;
}

declare module 'path' {
	const anyExport: any;
	export default anyExport;
}

declare module 'hardhat' {
	const anyExport: any;
	export = anyExport;
}

declare module 'body-parser' {
	const anyExport: any;
	export default anyExport;
}

declare module 'uuid' {
	export function v4(): string;
}

declare module 'jsonwebtoken' {
	export function sign(payload: any, secret: string, opts?: any): string;
	export function verify(token: string, secret: string): any;
	const jsonwebtoken: any;
	export default jsonwebtoken;
}

declare module 'express' {
	function express(): any;
	namespace express {
		interface Request {
			headers?: any;
			body?: any;
			query?: any;
			user?: any;
		}
		interface Response {
			status(code: number): Response;
			json(body?: any): Response;
		}
		type NextFunction = (err?: any) => void;
	}
	export default express;
}

declare module 'ethers' {
	const anyExport: any;
	export default anyExport;
}


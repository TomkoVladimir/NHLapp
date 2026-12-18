import {Link} from "react-router-dom";

export const ErrorPage = () => {
    return (
        <div className="error-bg d-flex align-items-center justify-content-center" style={{minHeight: '100vh'}}>
            <div className="glass text-center p-5" style={{maxWidth: 420}}>
                <h1 className="page-title mb-2">404</h1>
                <p className="page-subtitle mb-4">This page skated off the ice.</p>
                <Link to="/" className="btn btn-primary rounded-5">Back home</Link>
            </div>
        </div>
    )
}

const ExpressError=require("./ExpressError");
const messages={
 400:{title:"Let's check those details.",message:"Some information was missing or invalid. Please check it and try again."},
 401:{title:"Sign in to continue.",message:"Your account session may have ended. Please sign in and try again."},
 403:{title:"You don't have access.",message:"This action is only available to the account owner."},
 404:{title:"This page is no longer available.",message:"The stay or page may have moved or been removed. You can keep exploring other stays."},
 409:{title:"This information has changed.",message:"Refresh the page and try again."},
 413:{title:"Your upload is too large.",message:"Choose JPG, PNG or WebP photos up to 5 MB each, with no more than eight photos."},
 429:{title:"Please slow down.",message:"Wait a moment before trying again."},
 500:{title:"Something went wrong.",message:"Please try again in a moment. You can continue browsing or return home."},
 503:{title:"Temporarily unavailable.",message:"We couldn't connect to a service right now. Please retry in a moment."}
};
function safeStayReturn(value){return typeof value==="string"&&value.length<=1800&&/^\/listing(?:\?|$)/.test(value)&&!/[\\\r\n]/.test(value)?value:"/listing"}
function unavailableStay(backUrl){const error=new ExpressError(404,"This stay may have been removed or is no longer available. You can explore other accommodation.");error.title="This stay is no longer available.";error.backUrl=safeStayReturn(backUrl);return error}
function publicError(err){
 let status=Number(err?.status||err?.statusCode)||500,custom=err instanceof ExpressError;
 if(err?.name==="CastError")status=err.kind==="ObjectId"?404:400;
 else if(err?.name==="ValidationError")status=400;
 else if(err?.code===11000)status=409;
 else if(err?.name==="MulterError")status=err.code==="LIMIT_FILE_SIZE"?413:400;
 else if(err?.type==="entity.too.large")status=413;
 else if(err?.type==="entity.parse.failed")status=400;
 else if(["MongoServerSelectionError","MongooseServerSelectionError","MongoNetworkError","MongoNotConnectedError","MongoTopologyClosedError"].includes(err?.name))status=503;
 if(!messages[status])status=status>=400&&status<500?400:500;
 let {title,message}=messages[status];
 if(err?.name==="MulterError"&&err.code!=="LIMIT_FILE_SIZE")message="Select at most eight photos and check the supported file formats.";
 if(custom&&status<500){title=err.title||title;message=err.message||message}
 return {status,title,message,backUrl:custom?safeStayReturn(err.backUrl):"/listing"};
}
module.exports={publicError,safeStayReturn,unavailableStay};
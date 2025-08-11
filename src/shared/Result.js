const Result = {
  success: (data) => ({ success: true, data, error: null }),
  failure: (error) => ({success: false, data: null, error}),

  isSuccess: (result) => result.success,
  isFailure: (result) => !result.success,

  map: (result, fn)=> 
    Result.isSuccess(result) ? Result.success(fn(result.data)) : result,

  flatMap: (result, fn)=>
    Result.isSuccess(result) ? fn(result.data) : result

}
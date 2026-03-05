<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

abstract class Controller
{
    /**
     * Standardized success response.
     */
    protected function success($data = null, string $message = null, int $code = 200): JsonResponse
    {
        $response = [];
        if ($message) $response['message'] = $message;
        if ($data !== null) {
            if (is_array($data) && isset($data['data']) && isset($data['current_page'])) {
                $response = array_merge($response, $data);
            } else {
                $response['data'] = $data;
            }
        }

        return response()->json($response, $code);
    }

    /**
     * Standardized error response with logging.
     */
    protected function error(string $message, int $code = 500, \Exception $exception = null): JsonResponse
    {
        if ($exception) {
            Log::error($message . ': ' . $exception->getMessage(), [
                'exception' => $exception,
                'trace' => $exception->getTraceAsString()
            ]);
        }

        return response()->json(['message' => $message], $code);
    }
}
